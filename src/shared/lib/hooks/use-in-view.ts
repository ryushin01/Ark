// 훅은 브라우저에서만 의미가 있으므로 클라이언트 모듈로 표시합니다.
"use client";

// RefObject: useRef가 돌려주는 상자의 타입입니다.
import { type RefObject, useEffect, useState } from "react";

/**
 * 요소가 화면에 들어오면 true가 되는 훅입니다. 한 번 들어오면 다시 false로 돌아가지 않습니다(등장 효과는 한 번만).
 * IntersectionObserver가 없는 환경에서는 false로 남지만, 숨김 스타일은 html.js일 때만 적용되므로 내용은 보입니다.
 *
 * 제네릭 `<T extends Element>`: div든 figure든 어떤 요소의 ref라도 받을 수 있게 합니다.
 * rootMargin의 기본값 "0px 0px -10% 0px": 화면 아래쪽 10%를 뺀 영역에 들어와야 "보였다"로 칩니다.
 * (화면 맨 아래에 살짝 걸쳤을 때가 아니라 조금 올라왔을 때 떠오르게 하려는 것입니다.)
 */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  { rootMargin = "0px 0px -10% 0px" }: { rootMargin?: string } = {},
) {
  // 화면에 들어왔는지. 서버에서 그릴 때와 첫 렌더는 false입니다.
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    // ref.current에는 실제 DOM 요소가 들어 있습니다(effect는 DOM이 만들어진 뒤에 돕니다).
    const element = ref.current;
    // 요소가 없거나 브라우저가 지원하지 않으면 관찰하지 않습니다.
    if (!element || typeof IntersectionObserver === "undefined") return;
    // 관찰자를 만듭니다. 요소가 영역에 들어오거나 나갈 때 콜백이 불립니다.
    const observer = new IntersectionObserver(
      // 관찰 대상이 하나라 결과 배열의 첫 항목만 구조 분해로 꺼냅니다.
      ([entry]) => {
        if (entry?.isIntersecting) {
          // 들어왔으면 상태를 바꿔 다시 그리게 하고,
          setIsInView(true);
          // 더 볼 필요가 없으니 관찰을 끝냅니다.
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    // 정리 함수: 컴포넌트가 사라지면 관찰을 끝냅니다. (안 하면 사라진 요소를 계속 지켜봅니다)
    return () => observer.disconnect();
    // ref 객체는 변하지 않지만, 린트 규칙에 따라 effect가 읽는 값은 모두 적습니다.
  }, [ref, rootMargin]);

  return isInView;
}
