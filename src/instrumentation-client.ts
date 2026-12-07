// Next.js는 src/instrumentation-client.ts를 브라우저에서 앱 코드보다 먼저 실행합니다.
// 화면을 그리기 전에 오류 수집을 준비해, 첫 화면을 그리다 난 오류도 놓치지 않게 합니다.
import { initMonitoring } from "@/shared/lib";

// DSN이 없으면 아무것도 켜지 않고, 있어도 Sentry 본체는 페이지를 다 받은 뒤에 따로 받습니다.
initMonitoring();
