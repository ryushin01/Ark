// 브라우저의 스크롤을 다루므로 클라이언트 컴포넌트입니다.
"use client";

// useEffect: 화면이 그려진 "뒤"에 브라우저 쪽 일을 시작·정리하는 훅
// useRef: 다시 그려져도 유지되는 상자. 값을 바꿔도 화면을 다시 그리지 않습니다.
import { useEffect, useRef } from "react";
// 지금 화면 전환 중인지 알려 주는 SSGOI의 훅입니다.
import { useSsgoiTransition } from "@ssgoi/react";
// 부드러운 스크롤 라이브러리입니다.
import Lenis from "lenis";

// 움직임을 꺼야 하는지 알려 주는 훅입니다.
import { useMotionOff } from "@/shared/lib";

/**
 * Lenis 부드러운 스크롤을 켜는 컴포넌트입니다. 화면에는 아무것도 그리지 않습니다(null).
 * - 동작 줄이기를 켰거나 사이트의 움직임 설정을 껐으면 쓰지 않고 브라우저 기본 스크롤을 둡니다.
 * - 페이지를 옮길 때의 스크롤(새 화면은 맨 위, 뒤로 가면 보던 자리)은 화면 전환(SSGOI)과 ScrollRestoration이 맡습니다.
 * - 전환하는 동안에는 Lenis를 멈춰, 짧은 새 화면 아래의 빈 공간이 스크롤로 드러나지 않게 합니다.
 */
export function SmoothScroll() {
  // Lenis 인스턴스를 담아 두는 상자입니다. 아래 두 번째 effect가 꺼내 씁니다.
  const lenisRef = useRef<Lenis | null>(null);
  // 움직임을 꺼야 하면 true
  const motionOff = useMotionOff();
  // status는 "idle" 또는 "transitioning"입니다.
  const { status } = useSsgoiTransition();

  // [effect 1] Lenis를 만들고, 컴포넌트가 사라지거나 설정이 바뀌면 치웁니다.
  useEffect(() => {
    // 움직임을 껐으면 Lenis를 만들지 않습니다. 여기서 끝내면 정리할 것도 없습니다.
    if (motionOff) return;
    // anchors: true → 같은 화면 안의 `#` 링크(본문 바로가기 등)도 Lenis가 부드럽게 옮깁니다.
    const lenis = new Lenis({ anchors: true });
    // 다른 effect가 쓸 수 있게 상자에 넣어 둡니다.
    lenisRef.current = lenis;
    // Lenis는 매 프레임 raf(time)을 불러 줘야 움직입니다.
    // 이름 있는 함수 표현식(raf)을 써서 자기 자신을 다음 프레임에 다시 예약합니다.
    let frame = requestAnimationFrame(function raf(time) {
      // 이번 프레임의 스크롤 위치를 계산해 반영합니다.
      lenis.raf(time);
      // 다음 프레임도 예약하고, 취소할 수 있게 번호를 기억합니다.
      frame = requestAnimationFrame(raf);
    });
    // 정리 함수: 이 effect가 다시 돌기 직전과 컴포넌트가 사라질 때 React가 불러 줍니다.
    return () => {
      // 예약해 둔 다음 프레임을 취소합니다. (안 하면 사라진 Lenis를 계속 부릅니다)
      cancelAnimationFrame(frame);
      // Lenis가 걸어 둔 이벤트와 스타일을 모두 걷어 냅니다.
      lenis.destroy();
      // 상자를 비워, 두 번째 effect가 죽은 인스턴스를 건드리지 않게 합니다.
      lenisRef.current = null;
    };
    // motionOff가 바뀔 때만 다시 실행합니다.
  }, [motionOff]);

  // [effect 2] 화면 전환 중에는 스크롤을 멈춥니다.
  useEffect(() => {
    // 지금 살아 있는 Lenis를 꺼냅니다.
    const lenis = lenisRef.current;
    // Lenis가 없거나(움직임 끔) 전환 중이 아니면 할 일이 없습니다.
    if (!lenis || status !== "transitioning") return;
    // 전환이 시작됐으니 스크롤 입력을 멈춥니다.
    lenis.stop();
    // status가 바뀌어 이 effect가 정리될 때(= 전환이 끝났을 때) 다시 움직이게 합니다.
    return () => lenis.start();
    // 전환 상태가 바뀔 때마다 다시 판단합니다.
  }, [status]);

  // 동작만 하는 컴포넌트라 그릴 것이 없습니다.
  return null;
}
