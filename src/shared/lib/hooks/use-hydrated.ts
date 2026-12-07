// 훅이라 클라이언트 모듈입니다.
"use client";

import { useSyncExternalStore } from "react";

/** 아무것도 구독하지 않는 구독 함수입니다. 값이 바뀔 일이 없으므로 "구독 해제" 함수만 돌려줍니다. */
const subscribeNothing = () => () => {};
const onClient = () => true;
const onServer = () => false;

/**
 * React가 화면을 넘겨받았는지(hydration이 끝났는지) 알려 주는 훅입니다.
 * 서버에서 그릴 때와 넘겨받는 첫 렌더에서는 false, 그 뒤로는 true입니다.
 * "브라우저에서만 알 수 있는 것"(자바스크립트 동작 여부, 브라우저 기능 지원)에 따라 화면을 바꿀 때 씁니다.
 *
 * `useState(false)` + `useEffect(() => setState(true))`로도 만들 수 있지만, 그러면 넘겨받은 뒤 한 번 더 그립니다.
 * useSyncExternalStore는 서버용 값과 브라우저용 값을 따로 받아, 서버 HTML과 어긋나지 않으면서 바로 맞는 값을 줍니다.
 */
export function useHydrated() {
  return useSyncExternalStore(subscribeNothing, onClient, onServer);
}
