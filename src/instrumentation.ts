// Next.js는 src/instrumentation.ts를 서버가 뜰 때 한 번 읽습니다. 여기서 내보낸 onRequestError는
// 서버에서 오류가 날 때마다 불립니다.
import type { Instrumentation } from "next";

/**
 * 서버에서 난 오류(서버 컴포넌트, Route Handler, Server Action, proxy)를 Sentry로 보냅니다.
 * DSN이 없으면 아무것도 하지 않습니다. 요청 헤더·쿠키·쿼리 문자열은 보내지 않습니다.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  // 오류가 났을 때만 보고 모듈을 불러옵니다(동적 import). 평소의 서버 시작을 무겁게 하지 않습니다.
  const { reportServerError } = await import("@/shared/lib/index.server");
  await reportServerError(error, {
    path: request.path,
    method: request.method,
    // 어느 라우트 파일에서, 어떤 종류의 처리 중에 났는지
    routePath: context.routePath,
    routeType: context.routeType,
    renderSource: context.renderSource,
  });
};
