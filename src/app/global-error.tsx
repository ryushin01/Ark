// 오류 경계는 클라이언트 컴포넌트여야 합니다.
"use client";

import type { CSSProperties } from "react";

/**
 * 이 화면은 전역 CSS와 글꼴 없이 그려지므로(그것들을 불러오는 루트 레이아웃이 실패한 상황),
 * 필요한 모양을 인라인 스타일로 직접 줍니다. 디자인 토큰(CSS 변수)도 쓸 수 없어, globals.css의
 * 종이색(--paper)과 잉크색(--ink)과 같은 값을 여기에 적습니다. 토큰을 바꾸면 이 두 값도 함께 바꿉니다.
 */
const PAPER = "#f9f9f9";
const INK = "#131313";

const BODY_STYLE: CSSProperties = {
  margin: 0,
  // dvh: 휴대폰 브라우저의 주소창이 접히고 펴지는 것을 반영한 화면 높이
  minHeight: "100dvh",
  display: "grid",
  placeContent: "center",
  gap: 16,
  padding: 16,
  background: PAPER,
  color: INK,
  fontFamily: "system-ui, sans-serif",
};
/** 터치 대상 크기(44px)를 지킨 버튼 */
const BUTTON_STYLE: CSSProperties = {
  minHeight: 44,
  font: "inherit",
  color: "inherit",
  cursor: "pointer",
};

/**
 * 루트 레이아웃까지 실패했을 때의 마지막 오류 화면입니다.
 * 루트 레이아웃을 대신하므로 <html>과 <body>를 직접 그립니다.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ko">
      <body style={BODY_STYLE}>
        {/* React 19는 어디에 적은 <title>이든 <head>로 올려 줍니다. */}
        <title>오류 — Ark</title>
        <h1 style={{ margin: 0 }}>Ark를 불러오지 못했습니다.</h1>
        <p style={{ margin: 0 }}>잠시 뒤 다시 시도해 주세요.</p>
        <button type="button" onClick={() => retry()} style={BUTTON_STYLE}>
          다시 시도
        </button>
      </body>
    </html>
  );
}
