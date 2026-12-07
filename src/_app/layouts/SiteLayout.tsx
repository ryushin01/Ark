// 화면이 바뀌는 경계입니다. 이 안의 내용이 SSGOI의 전환 효과로 교체됩니다.
import { SsgoiRouteBoundary } from "@ssgoi/react/nextjs";

// 공개 사이트의 머리글(로고, 메뉴, 주석·움직임 설정)입니다.
import { SiteHeader } from "@/widgets/site-header";

// 같은 층(_app) 안의 파일은 상대 경로로 가져옵니다.
import { ScrollRestoration } from "../scroll/ScrollRestoration";
import { SmoothScroll } from "../scroll/SmoothScroll";
import { PageTransitions } from "../transitions/PageTransitions";
import { DataFallbackNotice } from "./DataFallbackNotice";
import { EarlyReveal } from "./EarlyReveal";
import { EarlyRevealHandoff } from "./EarlyRevealHandoff";
import styles from "./SiteLayout.module.css";

import type { ReactNode } from "react";

/**
 * 공개 사이트 공통 레이아웃입니다. 위에서부터
 * 본문 바로가기 → 머리글 → (부드러운 스크롤, 스크롤 위치 되돌리기, 화면 전환) → 본문 → 첫 화면 등장 효과 앞당기기 순서입니다.
 * 이 컴포넌트 자체는 서버 컴포넌트이고, 브라우저 동작이 필요한 조각만 클라이언트 컴포넌트로 끼워 넣습니다.
 */
export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    // <>…</>는 Fragment입니다. 불필요한 <div> 없이 여러 요소를 묶어 돌려줍니다.
    <>
      {/* 키보드 사용자가 Tab 한 번으로 머리글을 건너뛰어 본문으로 갑니다(KWCAG 6.4.1). 평소에는 숨어 있다가 초점을 받으면 보입니다. */}
      <a href="#main" className={styles.skipLink}>
        본문 바로가기
      </a>
      <SiteHeader />
      {/* 전환 엔진. 아래의 스크롤 컴포넌트들이 전환 상태(useSsgoiTransition)를 읽으므로 이 안에 둡니다. */}
      <PageTransitions>
        <SmoothScroll />
        <ScrollRestoration />
        {/* tabIndex={-1}: Tab 순서에는 들어가지 않지만, 본문 바로가기로 왔을 때 초점을 받을 수 있게 합니다. */}
        <main id="main" tabIndex={-1} className={styles.main}>
          <DataFallbackNotice />
          {/* 화면마다 달라지는 부분. 머리글과 안내는 경계 밖이라 전환 중에도 움직이지 않습니다. */}
          <SsgoiRouteBoundary className={styles.page}>{children}</SsgoiRouteBoundary>
        </main>
      </PageTransitions>
      {/* 본문 HTML 뒤에 두어, 등장 효과를 자바스크립트 번들보다 먼저 시작합니다. React가 넘겨받으면 관찰을 끝냅니다. */}
      <EarlyReveal />
      <EarlyRevealHandoff />
    </>
  );
}
