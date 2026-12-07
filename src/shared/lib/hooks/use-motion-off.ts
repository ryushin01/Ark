// 브라우저 설정을 읽으므로 클라이언트 모듈입니다.
"use client";

// useSyncExternalStore: React 밖에 있는 값(브라우저 설정, DOM 속성 등)을 "구독"해 화면과 맞추는 훅입니다.
import { useSyncExternalStore } from "react";

/** 운영체제의 "동작 줄이기" 설정을 묻는 미디어 쿼리 */
const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * 값이 바뀔 수 있는 두 곳을 지켜보다가, 바뀌면 React가 준 onChange를 부릅니다.
 * useSyncExternalStore는 이 함수가 "구독을 끊는 함수"를 돌려주기를 기대합니다.
 */
function subscribe(onChange: () => void) {
  // 1) 운영체제 설정이 바뀔 때
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  // 2) 사이트의 움직임 설정(<html data-motion="off">)이 바뀔 때. 속성 변화는 MutationObserver로 봅니다.
  const observer = new MutationObserver(onChange);
  // attributeFilter: 이 속성이 바뀔 때만 알려 달라는 뜻입니다.
  observer.observe(document.documentElement, { attributeFilter: ["data-motion"] });
  // 구독 해제 함수
  return () => {
    media.removeEventListener("change", onChange);
    observer.disconnect();
  };
}

/**
 * 지금 움직임을 꺼야 하는지 바로 읽습니다.
 * 이벤트 처리기처럼 훅을 쓸 수 없는 곳(클릭했을 때 한 번만 알면 되는 곳)에서 씁니다.
 */
export const isMotionOff = () =>
  window.matchMedia(QUERY).matches || document.documentElement.dataset.motion === "off";

/** 서버에서 그릴 때의 값입니다. 서버는 사용자의 설정을 모르므로 "움직임 켬"으로 둡니다. */
const getServerSnapshot = () => false;

/**
 * 움직임을 꺼야 하는지 알려 주는 훅입니다. 운영체제의 동작 줄이기와 사이트의 움직임 설정을 함께 봅니다.
 * 세 인자: (구독 함수, 브라우저에서 지금 값을 읽는 함수, 서버에서 쓸 값을 주는 함수)
 * useState + useEffect로도 만들 수 있지만, 그러면 첫 화면에서 값이 한 박자 늦게 맞춰져 깜빡일 수 있습니다.
 */
export function useMotionOff() {
  return useSyncExternalStore(subscribe, isMotionOff, getServerSnapshot);
}
