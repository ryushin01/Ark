// drill: 한 단계 깊이 들어가는 느낌의 전환, fade: 서서히 겹쳐 바뀌는 전환입니다.
import { drill, fade } from "@ssgoi/react/view-transitions";

// 설정 객체의 모양(타입)입니다. 오타를 내면 타입 검사에서 바로 잡힙니다.
import type { SsgoiConfig } from "@ssgoi/react";

// 중요: 설정 객체는 컴포넌트 "밖"(모듈 최상위)에 둡니다.
// 컴포넌트 안에서 만들면 렌더마다 새 객체가 생기고, SSGOI는 설정이 바뀐 줄 알고 엔진을 다시 만들어
// 저장해 둔 스크롤 위치를 잃습니다. 모듈 최상위의 값은 앱이 떠 있는 동안 딱 한 번만 만들어집니다.

/**
 * 움직임이 켜져 있을 때의 전환 규칙입니다.
 * - 계층을 따라 "안으로" 들어갈 때(홈 → 신화 계열 → 신, 목록·아카이브·유물 → 신, 전시실·신 → 유물)는 drill
 * - 같은 깊이의 이동(다른 신, 다른 메뉴)은 fade
 * - 뒤로 가거나 위 계층 링크(이동 경로)로 나오면 SSGOI가 알아서 반대 방향으로 움직입니다.
 */
export const motionConfig: SsgoiConfig = {
  // 스크롤은 Lenis(SmoothScroll)가 맡습니다. SSGOI의 입력 잠금을 끄고, 대신 전환하는 동안 Lenis를 멈춥니다.
  scrollLock: false,
  // 규칙 목록입니다. 주소 패턴에서 `*`는 한 단계, `**`는 여러 단계를 뜻합니다.
  transitions: [
    // 기본값: 어떤 이동이든 fade. priority를 아주 낮게 주어 아래의 구체적인 규칙이 먼저 적용됩니다.
    { priority: -100, on: "/**", transition: fade() },
    // 홈 → 신화 계열 화면: 한 단계 깊어집니다.
    { from: "/", to: "/pantheons/*", transition: drill() },
    // 여러 목록 화면 → 신 화면: 한 단계 깊어집니다. from에 배열을 주면 "이 중 어디서든"이 됩니다.
    {
      from: ["/", "/figures", "/pantheons/*", "/archive", "/vault/*"],
      to: "/figures/*",
      transition: drill(),
    },
    // 전시실 목록·신 화면 → 유물 상세: 한 단계 깊어집니다.
    { from: ["/vault", "/figures/*"], to: "/vault/*", transition: drill() },
  ],
};

/**
 * 움직임을 껐을 때의 설정입니다. 규칙이 없으니 화면이 그냥 바로 바뀝니다.
 * SSGOI는 운영체제의 "동작 줄이기"나 사이트의 움직임 설정을 스스로 읽지 않으므로 우리가 골라 줍니다.
 */
export const reducedConfig: SsgoiConfig = { transitions: [] };

/** 움직임을 꺼야 하면 빈 설정을, 아니면 전환 설정을 돌려줍니다. 항상 위의 두 객체 중 하나라 참조가 변하지 않습니다. */
export const selectConfig = (motionOff: boolean) => (motionOff ? reducedConfig : motionConfig);
