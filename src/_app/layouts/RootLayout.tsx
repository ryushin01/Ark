// 사이트 이름·주소·설명을 한곳에 모아 둔 설정입니다.
import { SITE } from "@/shared/config";

// 화면 글자 파일에 없는 한글 조각을 한가할 때 붙이는 컴포넌트입니다.
import { RestFonts } from "./RestFonts";

// 타입만 가져옵니다.
import type { Metadata } from "next";
import type { ReactNode } from "react";

// 모든 화면이 받는 전역 스타일(디자인 토큰, 기본 글꼴, 유틸리티 클래스)입니다.
import "../styles/globals.css";

/**
 * 모든 화면의 기본 <head> 정보입니다. Next.js가 이 값을 읽어 <title>·<meta>를 만듭니다.
 * 각 화면이 metadata를 따로 내보내면 그 값이 이 기본값을 덮어씁니다.
 */
export const metadata: Metadata = {
  // 상대 주소(/og.png 등)를 절대 주소로 바꿀 때의 기준입니다.
  metadataBase: new URL(SITE.url),
  // template의 %s 자리에 각 화면의 제목이 들어갑니다. 예) "제우스 — Ark"
  title: { default: SITE.title, template: `%s — ${SITE.name}` },
  description: SITE.description,
  // 링크를 공유했을 때 보이는 미리보기 카드 정보입니다.
  openGraph: { siteName: SITE.name, locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image" },
};

/**
 * 화면을 그리기 "전에" 실행하는 아주 작은 스크립트입니다.
 * - <html>에 js 클래스를 붙여 "자바스크립트가 동작한다"는 것을 CSS에 알립니다.
 * - 저장해 둔 주석·움직임 설정이 "off"면 <html data-annotations="off"> 처럼 표시합니다.
 * React가 넘겨받은 뒤에 하면 잠깐 깜빡이므로, 문서 맨 앞에서 먼저 처리합니다.
 * 저장소를 막아 둔 브라우저에서도 화면이 그려지도록 try로 감쌉니다.
 */
const INITIAL_SCRIPT = `document.documentElement.classList.add('js');try{['annotations','motion'].forEach(function(k){if(localStorage.getItem('ark-'+k)==='off')document.documentElement.dataset[k]='off'})}catch(e){}`;

/**
 * 모든 화면의 뼈대(<html>, <body>)입니다.
 * - html.js: 자바스크립트가 동작할 때만 등장 애니메이션의 시작 상태(숨김)를 적용합니다.
 *   자바스크립트가 없으면 내용이 처음부터 보입니다.
 */
export function RootLayout({ children }: { children: ReactNode }) {
  return (
    // lang="ko": 화면 낭독기와 번역기가 한국어로 읽게 합니다.
    // suppressHydrationWarning: 위 스크립트가 <html>의 class·data 속성을 바꾸므로, 서버 HTML과 다르다는 경고를 끕니다.
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* 글자 그대로 넣어야 하는 스크립트라 dangerouslySetInnerHTML을 씁니다. 내용이 우리가 쓴 고정 문자열이라 안전합니다. */}
        <script dangerouslySetInnerHTML={{ __html: INITIAL_SCRIPT }} />
        {/* 피드 리더가 소식 피드를 자동으로 찾게 합니다. 화면마다 metadata.alternates(canonical)를 따로 두어도 빠지지 않도록 head에 직접 둡니다. */}
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${SITE.name} 소식`}
          href={`${SITE.url}/feed.xml`}
        />
      </head>
      <body>
        {children}
        {/* 한글 바탕: 화면 글자 파일은 globals.css와 함께 받고, 나머지 글자 조각은 페이지를 다 받은 뒤 붙입니다. */}
        <RestFonts href="/fonts/batang-rest.css" />
      </body>
    </html>
  );
}
