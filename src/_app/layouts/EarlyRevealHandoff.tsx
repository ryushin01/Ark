// window를 만지므로 클라이언트 컴포넌트입니다.
"use client";

// 그린 뒤 브라우저에서 한 번 실행할 일을 적는 훅입니다.
import { useEffect } from "react";

// 전역 타입 보강: EarlyReveal 스크립트가 window에 붙여 둔 값을 TypeScript에 알려 줍니다.
// 이렇게 선언해 두면 `window.__arkEarlyReveal`을 any 없이 안전하게 쓸 수 있습니다.
declare global {
  interface Window {
    /** EarlyReveal 스크립트의 관찰(IntersectionObserver·MutationObserver)을 끝내는 손잡이. React가 넘겨받으면 끝냅니다. */
    __arkEarlyReveal?: { disconnect: () => void };
  }
}

/**
 * React가 화면을 넘겨받으면(hydration) EarlyReveal 스크립트의 관찰을 끝냅니다.
 * 그 뒤로는 각 컴포넌트의 useInView가 등장 효과를 맡으므로, 스크립트가 계속 지켜볼 필요가 없습니다.
 */
export function EarlyRevealHandoff() {
  // effect는 hydration이 끝난 뒤에 돕니다. 즉 "React가 넘겨받았다"는 신호로 쓸 수 있습니다.
  useEffect(() => {
    // 스크립트가 실행되지 않은 환경(IntersectionObserver 없음)에서는 값이 없으므로 `?.`로 부릅니다.
    window.__arkEarlyReveal?.disconnect();
    // 손잡이를 지워 관찰자가 메모리에 남지 않게 합니다.
    delete window.__arkEarlyReveal;
    // 의존성이 []라 화면에 붙을 때 딱 한 번만 실행합니다.
  }, []);
  // 동작만 하는 컴포넌트라 그릴 것이 없습니다.
  return null;
}
