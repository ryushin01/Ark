// 스크롤에 따라 움직이는 무대라 클라이언트 컴포넌트입니다.
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
// 정해진 시간에 한 번만 실행되게 하는 lodash 함수
import throttle from "lodash-es/throttle";

import {
  cssVars,
  type ImageCredit,
  pad2,
  skipsOptimization,
  smallSrc,
  type ThumbImage,
  tinySrc,
  useMotionOff,
} from "@/shared/lib";
import { CreditLine, HandArrow, HandCircle, HandNote } from "@/shared/ui";
import { SafeImage } from "@/shared/ui/safe-image";

import { thumbRatio } from "../lib/thumb-ratio";
import styles from "./ScoreStage.module.css";

/** 무대에 올릴 계열 하나(악보의 한 악장) */
export type ScoreMovement = {
  slug: string;
  name: string;
  nameEn: string;
  eraLabel: string;
  /** 첫 장이 대표 자료입니다. 나머지는 저작자 표기 의무가 없는 자료만 넣습니다. */
  images: ThumbImage[];
  /** 대표 자료(첫 장)가 출처 전체 목록(README)에 없을 때만(어드민에서 더하거나 고친 자료) 화면에 함께 보여 줄 출처 */
  coverCredit?: ImageCredit;
};

/** 콜라주 자리(무대 폭·높이에 대한 %). 재생선 둘레에 모입니다. */
const SLOTS = [
  { left: 6, top: 23, width: 20 },
  { left: 20, top: 13, width: 21 },
  { left: 38, top: 24, width: 15 },
  { left: 13, top: 52, width: 18 },
  { left: 32, top: 54, width: 17 },
];
/** 필름의 한 묶음에 넣는 그림 수 */
const FILM_IMAGES = 3;
/** 재생선의 가로 위치(무대 폭에 대한 비율). 필름에서 지금 계열의 묶음이 이 자리에 옵니다. */
const PLAYHEAD = 0.3;

/**
 * 첫 화면: 악보
 * 스크롤하면 자료 필름이 가로로 흐르고, 재생선 위에 온 계열의 자료가 콜라주로 펼쳐집니다.
 * 필름의 각 묶음은 계열 화면으로 가는 링크라 키보드로도 훑을 수 있습니다.
 * 자바스크립트가 없거나 움직임을 끄면 첫 계열을 고정해 보여 주고 필름은 직접 스크롤합니다.
 */
export function ScoreStage({ movements }: { movements: ScoreMovement[] }) {
  // 구역 전체(세로로 긴 스크롤 구간)와 필름(가로로 움직이는 목록)의 DOM 요소
  const sectionRef = useRef<HTMLElement>(null);
  const filmRef = useRef<HTMLOListElement>(null);
  // 지금 재생선 위에 온 계열의 순서
  const [active, setActive] = useState(0);
  const motionOff = useMotionOff();
  // 화면에 실제로 보여 줄 순서. 움직임을 끄면 항상 첫 계열입니다.
  const shownIndex = motionOff ? 0 : active;
  // 보여 줄 계열. 혹시 순서가 범위를 벗어나면 첫 계열로 대신합니다.
  const current = movements[shownIndex] ?? movements[0];
  // 첫 계열을 보고 있는지. 첫 화면의 그림만 먼저 받게 하는 데 씁니다.
  const isFirst = active === 0;

  // 스크롤 위치에 맞춰 필름을 옮기고 지금 계열을 정합니다.
  useEffect(() => {
    const section = sectionRef.current;
    const film = filmRef.current;
    if (!section || !film) return;
    // 움직임을 껐으면 필름을 원래 자리로 되돌리고 끝냅니다(이벤트를 걸지 않습니다).
    if (motionOff) {
      film.style.transform = "";
      return;
    }
    // 필름의 묶음들(<li>). children은 HTMLCollection이라 배열로 바꾸고, li 요소만 남깁니다.
    const groups = [...film.children].filter(
      (child): child is HTMLElement => child instanceof HTMLElement,
    );
    // 각 묶음의 왼쪽 위치(px). 창 크기가 바뀔 때만 다시 잽니다.
    let lefts: number[] = [];
    // 예약해 둔 프레임 번호. 0이면 예약 없음
    let frame = 0;

    /** 지금 스크롤 위치로 필름 자리와 계열을 계산합니다. */
    const update = () => {
      // 예약이 실행됐으니 비웁니다.
      frame = 0;
      const rect = section.getBoundingClientRect();
      // 이 구역을 지나는 동안 스크롤할 수 있는 거리. 0으로 나누지 않게 최소 1로 둡니다.
      const distance = Math.max(1, rect.height - window.innerHeight);
      // 진행 정도(0~1)를 "몇 번째 계열 근처인지"(0 ~ 계열 수-1)로 바꿉니다. 소수 부분은 두 계열 사이의 위치입니다.
      const position = Math.min(1, Math.max(0, -rect.top / distance)) * (groups.length - 1);
      const index = Math.floor(position);
      // 앞 묶음과 뒤 묶음의 왼쪽 위치 사이를 소수 부분만큼 섞어(선형 보간) 부드럽게 잇습니다.
      const from = lefts[index] ?? 0;
      const to = lefts[index + 1] ?? from;
      const left = from + (to - from) * (position - index);
      // 지금 묶음이 재생선 자리에 오도록 필름을 옮깁니다. translate3d는 GPU 합성으로 움직여 가볍습니다.
      film.style.transform = `translate3d(${section.clientWidth * PLAYHEAD - left}px, -50%, 0)`;
      // 가장 가까운 계열을 지금 계열로 삼습니다. 값이 같으면 React가 다시 그리지 않습니다.
      setActive(Math.round(position));
    };
    /** 묶음들의 위치를 다시 재고 화면을 맞춥니다. */
    const measure = () => {
      lefts = groups.map((group) => group.offsetLeft);
      update();
    };
    /** 다음 프레임에 update를 한 번만 예약합니다. 스크롤 이벤트가 한 프레임에 여러 번 와도 계산은 한 번입니다. */
    const request = () => {
      // `||=`: 왼쪽이 0(예약 없음)일 때만 오른쪽을 실행해 넣습니다.
      frame ||= requestAnimationFrame(update);
    };
    // 창 크기를 끄는 동안에는 자리 재기(레이아웃 읽기)를 0.1초에 한 번만 하고, 멈춘 뒤 한 번 더 잽니다.
    const onResize = throttle(measure, 100);

    // 처음 한 번 재고 그립니다.
    measure();
    // passive: true → 이 처리기는 스크롤을 막지 않는다는 약속. 브라우저가 기다리지 않고 바로 스크롤합니다.
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", onResize);
    // 정리 함수: 컴포넌트가 사라지거나 motionOff가 바뀌면 예약과 리스너를 모두 거둡니다.
    return () => {
      cancelAnimationFrame(frame);
      onResize.cancel();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", onResize);
    };
  }, [motionOff]);

  /** 키보드(Tab)로 필름의 링크에 들어오면 그 계열까지 스크롤합니다. 초점이 간 곳이 화면에 보이게 하려는 것입니다. */
  const focusMovement = (index: number) => {
    const section = sectionRef.current;
    if (!section || motionOff) return;
    // 구역을 지나는 스크롤 거리와, 문서 맨 위에서 구역까지의 거리
    const distance = section.offsetHeight - window.innerHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    // index번째 계열에 해당하는 스크롤 위치로 갑니다.
    window.scrollTo(0, top + (distance * index) / Math.max(1, movements.length - 1));
  };

  // 계열이 하나도 없으면 그릴 것이 없습니다.
  if (!current) return null;

  return (
    <section
      ref={sectionRef}
      className={styles.score}
      // --movements: 계열 수. CSS가 이 값으로 구역의 높이(스크롤 구간의 길이)를 정합니다.
      style={cssVars({ "--movements": movements.length })}
      aria-labelledby="home-title"
    >
      <div className={`${styles.stage} staff`}>
        {/* 화면의 큰 글자는 계열마다 바뀌는 장식이라, 변하지 않는 제목을 화면 낭독기용으로 따로 둡니다. */}
        <h1 id="home-title" className="sr-only">
          Ark — 세계 신화 도서관
        </h1>

        <HandNote className={styles.scrollNote}>
          스크롤
          <HandCircle className={styles.scrollCircle} />
        </HandNote>

        {/* key가 바뀌면 React가 콜라주를 새로 만들어, 계열이 바뀔 때마다 펼쳐지는 애니메이션이 다시 돕니다. */}
        <div key={current.slug} className={styles.collage} aria-hidden="true">
          {current.images.slice(0, SLOTS.length).map((image, index) => {
            // 이 그림이 놓일 자리
            const slot = SLOTS[index];
            return (
              <div
                key={image.src}
                // 첫 계열의 그림은 등장 효과 없이 바로 보입니다(첫 화면 LCP).
                className={isFirst ? `${styles.tile} ${styles.tileFirst}` : styles.tile}
                // 자리(%)와 순서를 CSS 변수로, 비율은 평범한 스타일로 넘깁니다.
                style={cssVars(
                  {
                    "--left": slot?.left,
                    "--top": slot?.top,
                    "--width": slot?.width,
                    "--i": index,
                  },
                  { aspectRatio: `${image.width} / ${image.height}` },
                )}
              >
                <SafeImage
                  src={smallSrc(image.src)}
                  unoptimized={skipsOptimization(image.src)}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 28vw, 50vw"
                  // 첫 화면의 앞 두 장만 높은 우선순위로 받습니다.
                  fetchPriority={index < 2 && isFirst ? "high" : undefined}
                  loading={isFirst ? "eager" : "lazy"}
                  className={styles.tileImage}
                />
              </div>
            );
          })}
        </div>

        <div className={styles.playhead} aria-hidden="true" />

        <p className={styles.title} aria-hidden="true">
          <span lang="en">{current.nameEn.toUpperCase()}</span>
          <span className={styles.titleEra}>({current.eraLabel})</span>
        </p>

        <div className={styles.filmWindow}>
          <ol ref={filmRef} className={styles.film}>
            {movements.map((movement, index) => (
              <li key={movement.slug} className={styles.group}>
                <Link
                  href={`/pantheons/${movement.slug}`}
                  className={styles.groupLink}
                  onFocus={() => focusMovement(index)}
                >
                  {/* 그림뿐인 링크라 화면 낭독기용 이름을 넣습니다. */}
                  <span className="sr-only">{movement.name}</span>
                  {movement.images.slice(0, FILM_IMAGES).map((image) => (
                    <span
                      key={image.src}
                      className={styles.thumb}
                      style={{ aspectRatio: thumbRatio(image) }}
                    >
                      <SafeImage
                        src={tinySrc(image.src)}
                        unoptimized={skipsOptimization(image.src)}
                        alt=""
                        fill
                        sizes="160px"
                        className={styles.thumbImage}
                      />
                    </span>
                  ))}
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className={styles.bottom}>
          <p className={styles.counter}>
            <span>
              {pad2(shownIndex + 1)} / {pad2(movements.length)}
            </span>
            {/* 긴 무대를 건너뛰어 목록으로 바로 가는 링크(키보드·화면 낭독기 사용자를 위한 지름길) */}
            <a href="#pantheons" className={styles.skip}>
              목록으로 건너뛰기
            </a>
          </p>
          <div className={styles.now}>
            <p>
              <span aria-hidden="true">▸ </span>
              {current.name}
            </p>
            {current.coverCredit && (
              <p className={styles.credit}>
                <CreditLine credit={current.coverCredit} linkClassName={styles.creditLink} />
              </p>
            )}
          </div>
          <div className={styles.more}>
            <HandNote className={styles.moreNote}>
              자세히
              <HandArrow className={styles.moreArrow} />
            </HandNote>
            <Link href={`/pantheons/${current.slug}`} className={styles.moreLink}>
              {/* 보이는 글자는 "계열 보기"지만, 화면 낭독기에는 "그리스 신화 계열 보기"로 읽힙니다. */}
              <span className="sr-only">{current.name} </span>계열 보기
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
