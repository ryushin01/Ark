// document에 <link>를 붙이므로 클라이언트 컴포넌트입니다.
"use client";

// 그린 뒤 브라우저에서 할 일을 적는 훅입니다.
import { useEffect } from "react";

/** 페이지를 다 받은 뒤 기다리는 시간(ms). 첫 화면 그리기와 겹치지 않게 합니다. */
const DELAY_MS = 1000;
/** 브라우저가 계속 바빠도 이 시간(ms)이 지나면 붙입니다. */
const IDLE_TIMEOUT_MS = 2000;

/**
 * 화면 글자 파일에 없는 한글(검색어, 어드민에서 새로 쓴 글, 데이터베이스에만 있는 글 등)을 위한
 * 바탕 글꼴 조각 CSS를 페이지를 다 받고 한가할 때 붙입니다.
 * CSS 안의 @font-face는 선언일 뿐이라, 조각 파일 자체는 그 글자를 화면에 쓸 때만 받습니다.
 */
export function RestFonts({ href }: { href: string }) {
  useEffect(() => {
    // 정리할 때 취소할 수 있게 예약 번호와 만든 요소를 기억합니다.
    // ReturnType<typeof setTimeout>: 브라우저와 Node의 타이머 번호 타입이 달라, 함수의 반환 타입을 그대로 빌려 씁니다.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idle: number | undefined;
    let link: HTMLLinkElement | undefined;

    /** <link rel="stylesheet">를 만들어 <head>에 붙입니다. */
    const attach = () => {
      // 요소를 지역 상수로 만들어 두면 아래 onload에서 "아직 있는지" 확인하지 않아도 됩니다.
      const element = document.createElement("link");
      element.rel = "stylesheet";
      element.href = href;
      // media="print"로 걸면 브라우저가 "화면에는 급하지 않다"고 보고 가장 낮은 우선순위로 받습니다.
      element.media = "print";
      // 다 받으면 화면에도 적용합니다.
      element.onload = () => {
        element.media = "all";
      };
      document.head.append(element);
      // 정리 함수가 지울 수 있게 바깥 변수에 남깁니다.
      link = element;
    };

    /** 조금 기다렸다가, 브라우저가 한가할 때 attach를 부릅니다. */
    const schedule = () => {
      timer = setTimeout(() => {
        // requestIdleCallback은 Safari 등에 없을 수 있어 있는지 확인하고 씁니다.
        if (typeof window.requestIdleCallback === "function")
          idle = window.requestIdleCallback(attach, { timeout: IDLE_TIMEOUT_MS });
        // 없으면 바로 붙입니다.
        else attach();
      }, DELAY_MS);
    };

    // 문서를 이미 다 받았으면 바로 예약하고,
    if (document.readyState === "complete") schedule();
    // 아니면 다 받았을 때(load) 한 번만 예약합니다.
    else window.addEventListener("load", schedule, { once: true });

    // 정리 함수: 화면을 떠나거나 href가 바뀌면 예약을 취소하고 붙인 요소를 뗍니다.
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", schedule);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      link?.remove();
    };
    // href가 바뀌면 이전 것을 치우고 새로 붙입니다.
  }, [href]);

  // 동작만 하는 컴포넌트라 그릴 것이 없습니다.
  return null;
}
