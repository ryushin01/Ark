// Sentry 브라우저 SDK에서 "실제로 쓰는 함수만" 골라 다시 내보냅니다.
// `import * as Sentry`처럼 통째로 가져오면 번들러가 안 쓰는 기능(리플레이·피드백 등)을 덜어 내기 어렵습니다.
// 이 파일은 index.ts가 `import("./sentry")`로 나중에 따로 받으므로, 첫 화면 번들에는 들어가지 않습니다.
export { captureException, captureMessage, init, withScope } from "@sentry/browser";
