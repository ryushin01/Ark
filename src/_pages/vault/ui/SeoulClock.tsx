// 시각은 브라우저에서만 알 수 있어 클라이언트 컴포넌트입니다.
"use client";

import { useSyncExternalStore } from "react";

/**
 * 시각을 "서울 기준 24시간제 시:분"으로 적어 주는 도구입니다.
 * Intl.DateTimeFormat은 만드는 비용이 있어, 컴포넌트 밖에서 한 번만 만들어 계속 씁니다.
 */
const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** 화면을 다시 맞추는 간격(ms). 분이 바뀐 뒤 늦어도 15초 안에 따라갑니다. */
const TICK_MS = 15_000;

/** 일정 간격으로 React에 "값이 바뀌었을 수 있다"고 알립니다. 돌려주는 함수는 타이머를 끕니다. */
function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, TICK_MS);
  return () => window.clearInterval(timer);
}

/** 지금 시각 글자. 같은 분 안에서는 같은 글자가 나오므로 그동안은 다시 그리지 않습니다. */
const now = () => format.format(new Date());
/** 서버는 방문자가 볼 때의 시각을 모르므로 자리만 채워 둡니다. */
const placeholder = () => "--:--";

/** 서울의 지금 시각(시:분)입니다. 서버에서는 자리만 그려 두고, 브라우저에서 채운 뒤 15초마다 맞춥니다. */
export function SeoulClock() {
  const time = useSyncExternalStore(subscribe, now, placeholder);
  return (
    // 서버 HTML("--:--")과 브라우저의 값이 다른 것이 정상이라 경고를 끕니다.
    <time lang="en" suppressHydrationWarning>
      {time} KST
    </time>
  );
}
