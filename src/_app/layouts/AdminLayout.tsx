// Radix Themes의 최상위 컴포넌트입니다. 이 안의 Radix 컴포넌트들이 색·크기·모서리 설정을 물려받습니다.
import { Theme } from "@radix-ui/themes";

// 화면 글자 파일에 없는 한글 조각을 한가할 때 붙이는 컴포넌트입니다.
import { RestFonts } from "./RestFonts";

// 타입만 가져옵니다(빌드하면 사라집니다).
import type { ReactNode } from "react";

// CSS는 import만 해도 이 레이아웃을 쓰는 화면에 함께 실립니다.
// Radix의 기본 스타일(압축 전 약 680KB)이라 어드민에서만 받도록 이 파일에서만 가져옵니다.
import "@radix-ui/themes/styles.css";
// 그 위에 덮어쓰는 우리 어드민 색·글꼴입니다. 뒤에 가져온 CSS가 이깁니다.
import "@/shared/ui/admin/admin-theme.css";

/**
 * 어드민 화면들의 <title>과 검색 노출 설정입니다. Next.js가 이 객체를 읽어 <head>를 만듭니다.
 * - template의 %s 자리에 각 화면의 제목이 들어갑니다. 예) "신 — Ark 관리자"
 * - 어드민은 검색 엔진에 보이지 않게 합니다.
 */
export const adminMetadata = {
  title: { default: "관리자", template: "%s — Ark 관리자" },
  robots: { index: false, follow: false },
};

/**
 * 어드민 전체를 감싸는 레이아웃입니다. Radix Themes만 쓰고 공개 사이트의 디자인 토큰은 쓰지 않습니다.
 * 색·모양은 admin-theme.css에서 먹색·밝은 회색 종이로 맞추고, 바탕은 body가 칠합니다.
 */
export function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Theme
      // 강조색과 회색 계열을 모두 중립 회색으로 둡니다.
      accentColor="gray"
      grayColor="gray"
      // 모서리를 둥글리지 않습니다.
      radius="none"
      // Theme이 스스로 배경을 칠하지 않게 합니다(body의 종이색이 보이도록).
      hasBackground={false}
      // admin-theme.css가 이 이름을 기준으로 스타일을 덮어씁니다.
      className="ark-admin"
    >
      {/* 어드민용 글꼴의 나머지 글자 조각. 페이지를 다 받은 뒤 붙입니다. */}
      <RestFonts href="/fonts/admin-sans-rest.css" />
      {children}
    </Theme>
  );
}
