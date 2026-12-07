import { forwardEnvelope } from "@/shared/lib/index.server";

/**
 * `/api/monitoring`의 POST 처리기입니다. 브라우저 Sentry SDK의 터널(`tunnel: "/api/monitoring"`)입니다.
 * 브라우저가 Sentry로 직접 보내지 않고 우리 서버(같은 출처)로 보내면, 서버가 Sentry로 넘깁니다.
 * 그래서 CSP의 connect-src를 넓히지 않아도 되고, 광고 차단기에도 덜 막힙니다.
 */
export function POST(request: Request) {
  return forwardEnvelope(request);
}
