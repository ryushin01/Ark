// 브라우저의 DOM과 저장소를 읽고 쓰므로 클라이언트 모듈입니다.
"use client";

import { useSyncExternalStore } from "react";

/** 화면 설정의 종류: 손글씨 주석 보이기, 움직임 켜기 */
export type Preference = "annotations" | "motion";

/**
 * <html>의 data-annotations·data-motion 속성이 바뀌면 React에 알립니다.
 * 설정 버튼이 두 군데(세로 띠, 전체 화면 메뉴)에 있어도, 둘 다 같은 속성을 구독하므로 항상 같은 상태를 보여 줍니다.
 */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-annotations", "data-motion"],
  });
  return () => observer.disconnect();
}

/** 서버에서 그릴 때의 값. 기본은 켬입니다. */
const getServerSnapshot = () => true;

/**
 * 화면 설정(주석, 움직임)을 읽고 바꾸는 훅입니다. [켜져 있는지, 뒤집는 함수]를 돌려줍니다(useState와 같은 모양).
 * 값은 React state가 아니라 <html>의 data 속성에 둡니다. CSS가 그 속성을 직접 보고 주석을 숨기거나 움직임을 끄므로,
 * 설정을 바꿔도 화면 전체를 다시 그릴 필요가 없습니다. 다음 방문을 위해 브라우저 저장소(localStorage)에도 남깁니다.
 */
export function usePreference(name: Preference) {
  const isOn = useSyncExternalStore(
    subscribe,
    // "off"가 아니면(속성이 없으면) 켜진 것입니다.
    () => document.documentElement.dataset[name] !== "off",
    getServerSnapshot,
  );
  const toggle = () => {
    const next = !isOn;
    // 켜면 속성을 지우고, 끄면 "off"를 적습니다. 속성이 바뀌면 위 구독이 알아채 다시 그립니다.
    if (next) delete document.documentElement.dataset[name];
    else document.documentElement.dataset[name] = "off";
    try {
      // 저장소에도 같은 규칙으로 남깁니다. 다음에 열 때 RootLayout의 첫 스크립트가 이 값을 읽습니다.
      if (next) localStorage.removeItem(`ark-${name}`);
      else localStorage.setItem(`ark-${name}`, "off");
    } catch {
      // 저장소를 막아 둔 브라우저에서는 이번 방문에만 적용합니다.
    }
  };
  // `as const`: 길이와 순서가 정해진 튜플로 돌려줍니다. 그래야 구조 분해한 두 값의 타입이 각각 정확합니다.
  return [isOn, toggle] as const;
}
