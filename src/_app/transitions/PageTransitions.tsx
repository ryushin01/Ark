// 이 파일은 브라우저에서 도는 "클라이언트 컴포넌트"입니다.
// 아래에서 훅(useMotionOff)으로 브라우저 설정을 읽으므로 맨 위에 이 한 줄이 꼭 있어야 합니다.
"use client";

// 화면 전환 라이브러리 SSGOI의 최상위 컴포넌트입니다. 이 안에 들어온 화면들이 서로 바뀔 때 움직입니다.
import { Ssgoi } from "@ssgoi/react";

// "지금 움직임을 꺼야 하는가"를 알려 주는 우리 훅입니다. (운영체제의 동작 줄이기 + 사이트의 움직임 설정)
import { useMotionOff } from "@/shared/lib";

// 움직임 여부에 따라 전환 설정을 골라 주는 함수입니다. 설정 본문은 config.ts에 있습니다.
import { selectConfig } from "./config";

// 타입만 가져올 때는 `import type`을 씁니다. 빌드하면 흔적 없이 사라져 번들이 커지지 않습니다.
import type { ReactNode } from "react";

/**
 * 화면 전환을 켜는 껍데기 컴포넌트입니다.
 * - 이 컴포넌트는 "전환 엔진"만 제공합니다. 실제로 바뀌는 화면의 경계(SsgoiRouteBoundary)는 SiteLayout의 main 안에 있습니다.
 * - children은 서버에서 그린 화면이 그대로 들어옵니다. 클라이언트 컴포넌트가 서버 컴포넌트를 children으로 받는 것은
 *   괜찮습니다(직접 import하지만 않으면 됩니다).
 */
export function PageTransitions({ children }: { children: ReactNode }) {
  // 움직임을 꺼야 하면 true입니다. 설정이 바뀌면 이 컴포넌트가 다시 그려져 값이 따라옵니다.
  const motionOff = useMotionOff();
  // selectConfig는 미리 만들어 둔 두 객체 중 하나를 돌려주므로, 다시 그려져도 같은 객체가 들어갑니다.
  // (렌더마다 새 객체를 넘기면 SSGOI가 엔진을 다시 만들어 저장해 둔 스크롤 위치를 잃습니다.)
  return <Ssgoi config={selectConfig(motionOff)}>{children}</Ssgoi>;
}
