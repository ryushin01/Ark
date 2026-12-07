// 브라우저의 음성 합성을 쓰고 재생 상태를 가지므로 클라이언트 컴포넌트입니다.
"use client";

import { useEffect, useRef, useState } from "react";

import { pad2, useHydrated } from "@/shared/lib";
import { VisuallyHidden } from "@/shared/ui";

import styles from "./LorePlayer.module.css";

/** 재생 상태: 시작 전, 읽는 중, 잠시 멈춤, 끝까지 읽음 */
type Status = "idle" | "playing" | "paused" | "ended";

/** 한국어 음성 합성이 1초에 읽는 글자 수(공백 포함, 보통 빠르기). 전체 길이를 어림합니다. */
const CHARS_PER_SECOND = 7;

/** 상태가 바뀔 때 화면 낭독기에 알릴 문장. Record<Status, …>라 상태 하나라도 빠뜨리면 타입 오류가 납니다. */
const STATUS_TEXT: Record<Status, string> = {
  idle: "",
  playing: "이야기를 읽고 있습니다",
  paused: "잠시 멈췄습니다",
  ended: "이야기를 끝까지 읽었습니다",
};

/** 이 브라우저가 음성 합성을 지원하는지. window를 읽으므로 브라우저에서만 부릅니다. */
const isSupported = () => "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

/** 초를 "분:초"로 적습니다. 예) 75 → "1:15" */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${pad2(Math.floor(seconds % 60))}`;

/**
 * 문장 단위로 나눕니다. 긴 글을 한 번에 읽히면 일부 브라우저가 15초쯤에서 멈춥니다.
 * (?<=[.!?。]): "문장 끝 기호 바로 뒤"라는 자리만 찾는 후방 탐색입니다. 기호 자체는 잘라 내지 않고 남깁니다.
 */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?。])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/**
 * 이야기 듣기: 유물 설명을 브라우저 음성 합성(Web Speech API, 한국어 목소리)으로 읽어 줍니다. 외부 음성 파일은 없습니다.
 * 재생 버튼은 누름 상태(aria-pressed)로 재생·일시 정지를 알리고, 진행 막대는 읽은 만큼(aria-valuenow)을 알립니다.
 * 음성 합성을 지원하지 않는 브라우저에서는 버튼 대신 안내를 보여 줍니다.
 */
export function LorePlayer({ text, title = "이야기 듣기" }: { text: string; title?: string }) {
  // 서버는 브라우저의 기능을 모릅니다. 넘겨받기 전에는 "지원한다"고 보고 버튼을 그려 두고(서버 HTML과 같게),
  // 넘겨받은 뒤에 실제로 확인합니다.
  const hydrated = useHydrated();
  const supported = !hydrated || isSupported();
  const [status, setStatus] = useState<Status>("idle");
  // 지금까지 읽은 글자 수
  const [spoken, setSpoken] = useState(0);
  /**
   * 재생 "회차" 번호입니다. 다시 재생하면 1 올립니다.
   * 음성 합성의 이벤트는 취소한 뒤에도 늦게 도착할 수 있습니다. 각 이벤트가 자기 회차 번호를 기억해 두었다가
   * 지금 번호와 다르면(= 이미 지난 재생이면) 아무것도 하지 않게 합니다.
   */
  const tokenRef = useRef(0);
  // 어림한 전체 길이(초). 최소 1초
  const duration = Math.max(1, Math.round(text.length / CHARS_PER_SECOND));
  // 진행 정도(0~1). 끝났으면 1로 고정합니다.
  const progress = status === "ended" ? 1 : Math.min(1, spoken / text.length);
  const elapsed = Math.round(progress * duration);
  const isPlaying = status === "playing";

  // 화면을 떠나면 읽기를 멈춥니다. effect 본문은 비어 있고 정리 함수만 돌려주는 모양입니다.
  useEffect(
    () => () => {
      if (isSupported()) window.speechSynthesis.cancel();
    },
    [],
  );

  /** 처음부터 읽기 시작합니다. */
  const start = () => {
    const synth = window.speechSynthesis;
    // 읽던 것이 있으면 멈춥니다.
    synth.cancel();
    // 새 회차 번호를 받습니다(++을 앞에 붙이면 올린 뒤의 값을 줍니다).
    const token = ++tokenRef.current;
    // 한국어 목소리를 찾습니다. 없으면 브라우저 기본 목소리로 읽습니다.
    const voice = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith("ko"));
    // 이 문장이 전체 글에서 시작하는 자리
    let offset = 0;
    const sentences = splitSentences(text);
    sentences.forEach((sentence, index) => {
      // 문장 하나가 "발화" 하나입니다. speak로 줄을 세우면 브라우저가 차례로 읽습니다.
      const utterance = new SpeechSynthesisUtterance(sentence);
      // 이 문장의 시작 자리를 기억해 둡니다(아래 이벤트 처리기들이 씁니다).
      const base = offset;
      // 다음 문장은 이 문장 길이 + 띄어쓰기 하나 뒤에서 시작합니다.
      offset += sentence.length + 1;
      utterance.lang = "ko-KR";
      if (voice) utterance.voice = voice;
      // 문장을 읽기 시작할 때
      utterance.onstart = () => {
        if (token === tokenRef.current) setSpoken(base);
      };
      // 낱말 경계를 지날 때마다(지원하는 브라우저에서) 읽은 자리를 갱신합니다.
      utterance.onboundary = (event) => {
        if (token === tokenRef.current) setSpoken(base + event.charIndex);
      };
      // 문장을 다 읽었을 때
      utterance.onend = () => {
        if (token !== tokenRef.current) return;
        setSpoken(base + sentence.length + 1);
        // 마지막 문장이면 끝났다고 표시합니다.
        if (index === sentences.length - 1) setStatus("ended");
      };
      synth.speak(utterance);
    });
    setSpoken(0);
    setStatus("playing");
  };

  /** 버튼을 누를 때: 읽는 중이면 멈추고, 멈춰 있으면 이어 읽고, 그 밖에는(시작 전·끝난 뒤) 처음부터 읽습니다. */
  const toggle = () => {
    const synth = window.speechSynthesis;
    if (status === "playing") {
      synth.pause();
      setStatus("paused");
    } else if (status === "paused") {
      synth.resume();
      setStatus("playing");
    } else {
      start();
    }
  };

  return (
    <div className={styles.player}>
      <div className={styles.head}>
        <h2 className={styles.title}>{title}</h2>
        {supported && (
          <button
            type="button"
            className={styles.play}
            // 누름 상태로 "읽는 중"을 알립니다.
            aria-pressed={isPlaying}
            // 아이콘뿐인 버튼이라 이름을 줍니다.
            aria-label="이야기 읽어 주기"
            onClick={toggle}
          >
            {/* data-playing: CSS가 이 값을 보고 ▶ / ❚❚ 모양을 바꿉니다. */}
            <span aria-hidden="true" className={styles.icon} data-playing={isPlaying} />
          </button>
        )}
      </div>
      {supported ? (
        <div className={styles.track}>
          <span className={styles.time} lang="en">
            {clock(elapsed)}
          </span>
          <div
            className={styles.bar}
            // 진행 막대라는 역할과 값을 보조기기에 알립니다.
            role="progressbar"
            aria-label="이야기 진행"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            // 숫자 대신 읽어 줄 글. 예) "0:12 / 약 0:40"
            aria-valuetext={`${clock(elapsed)} / 약 ${clock(duration)}`}
          >
            {/* 너비를 바꾸지 않고 scaleX로 늘립니다. 레이아웃을 다시 계산하지 않아 가볍습니다. */}
            <span className={styles.fill} style={{ transform: `scaleX(${progress})` }} />
          </div>
          <span className={styles.time} lang="en">
            {clock(duration)}
          </span>
        </div>
      ) : (
        <p className={styles.note}>이 브라우저는 읽어 주기(음성 합성)를 지원하지 않습니다.</p>
      )}
      {/* 상태 안내는 눈에 보이지 않고 화면 낭독기만 읽습니다. role="status"인 요소는 처음부터 있어야 바뀐 내용을 읽어 줍니다. */}
      <span role="status">
        <VisuallyHidden>{STATUS_TEXT[status]}</VisuallyHidden>
      </span>
    </div>
  );
}
