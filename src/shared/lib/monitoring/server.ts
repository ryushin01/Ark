// ky: fetch를 감싼 작은 HTTP 클라이언트입니다. 시간 제한·재시도 같은 설정을 한곳에 모을 수 있습니다.
import ky from "ky";

import {
  buildServerErrorEnvelope,
  checkEnvelope,
  envelopeUrl,
  MAX_ENVELOPE_BYTES,
  parseDsn,
  type ServerErrorContext,
} from "./envelope";

// 브라우저 번들이 이 파일을 가져오면 빌드가 실패하게 합니다.
import "server-only";

// 환경 변수는 모듈을 불러올 때가 아니라 "부를 때" 읽도록 함수로 둡니다. 테스트에서 값을 바꿔 가며 확인할 수 있습니다.

/** 브라우저 SDK가 쓰는 DSN. 터널은 envelope 머리의 DSN이 이것과 같을 때만 넘깁니다. */
const browserDsn = () => parseDsn(process.env.NEXT_PUBLIC_SENTRY_DSN);

/** 서버 오류를 보낼 DSN. SENTRY_DSN이 있으면 서버 오류만 그 프로젝트로 보냅니다. */
const serverDsn = () => parseDsn(process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN);

/** Sentry가 느려도 응답을 오래 붙잡지 않습니다(ms). */
const FORWARD_TIMEOUT_MS = 3000;

/**
 * Sentry로 envelope을 보내는 ky 인스턴스입니다. 설정을 미리 넣어 두고 여러 곳에서 같이 씁니다.
 * - throwHttpErrors: false → 4xx·5xx여도 예외를 던지지 않습니다. 응답 상태를 SDK에 그대로 돌려줘야 하기 때문입니다.
 * - retry: 0 → 다시 시도하지 않습니다. 실패한 오류 보고를 붙잡고 있을 이유가 없습니다.
 */
const sentry = ky.create({
  timeout: FORWARD_TIMEOUT_MS,
  throwHttpErrors: false,
  retry: 0,
  headers: { "Content-Type": "application/x-sentry-envelope" },
});

/** SDK가 요청을 늦추는 데 쓰는 Sentry 응답 헤더입니다. 성공(200)에도 붙을 수 있습니다. */
const RATE_LIMIT_HEADERS = ["retry-after", "x-sentry-rate-limits"] as const;

/**
 * 요청 본문을 조금씩 읽으며 바이트 수를 셉니다. 상한을 넘으면 바로 멈추고 null을 돌려줍니다.
 * `await request.text()`는 본문을 통째로 메모리에 올립니다. 누가 아주 큰 본문을 보내면 서버가 위험해지므로,
 * Content-Length 없이 나눠 보내는(chunked) 큰 요청도 다 받기 전에 끊을 수 있게 스트림으로 읽습니다.
 */
export async function readBoundedText(request: Request, limit: number): Promise<string | null> {
  // 본문이 없는 요청이면 빈 글자입니다.
  if (!request.body) return "";
  // 스트림에서 조각을 하나씩 꺼내는 리더
  const reader = request.body.getReader();
  // 바이트 → 글자 변환기
  const decoder = new TextDecoder();
  let received = 0;
  let text = "";
  // 끝날 때까지 되풀이합니다. 탈출은 안쪽의 break·return이 합니다.
  for (;;) {
    // done이 true면 다 읽은 것이고, 아니면 value에 바이트 조각이 들어 있습니다.
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    // 상한을 넘으면 나머지를 받지 않겠다고 알리고 끝냅니다.
    if (received > limit) {
      await reader.cancel();
      return null;
    }
    // stream: true → 한글처럼 여러 바이트인 글자가 조각 경계에서 잘려도 다음 조각과 이어서 풉니다.
    text += decoder.decode(value, { stream: true });
  }
  // 변환기 안에 남은 마지막 글자를 마저 꺼냅니다.
  return text + decoder.decode();
}

/**
 * 브라우저 envelope 중계 (`/api/monitoring`)
 * DSN이 없으면 404, 너무 크면 413, 우리 DSN이 아니면 400을 돌려줍니다.
 * Sentry의 응답 상태와 요청 제한 헤더를 그대로 돌려줘 SDK가 보내는 빈도를 조절하게 합니다.
 */
export async function forwardEnvelope(request: Request): Promise<Response> {
  const dsn = browserDsn();
  // 모니터링을 켜지 않은 배포에서는 이 경로가 없는 것처럼 답합니다.
  if (!dsn) return new Response(null, { status: 404 });

  // 1차 확인: 보낸 쪽이 밝힌 크기. 헤더가 없으면 0으로 봅니다.
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_ENVELOPE_BYTES) return new Response(null, { status: 413 });
  // 2차 확인: 실제로 읽으며 셉니다(헤더는 거짓일 수 있습니다).
  const body = await readBoundedText(request, MAX_ENVELOPE_BYTES);
  if (body === null) return new Response(null, { status: 413 });
  // 우리 프로젝트로 가는 envelope만 넘깁니다.
  if (!checkEnvelope(body, dsn)) return new Response(null, { status: 400 });

  try {
    const response = await sentry.post(envelopeUrl(dsn), { body });
    // 필요한 헤더만 골라 그대로 돌려줍니다.
    const headers = new Headers();
    for (const name of RATE_LIMIT_HEADERS) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(null, { status: response.status, headers });
  } catch {
    // Sentry에 닿지 못했거나 시간 제한에 걸렸습니다. 502 = 뒤쪽 서버 문제
    return new Response(null, { status: 502 });
  }
}

/** 서버 오류를 Sentry로 보냅니다. DSN이 없거나 보내지 못해도 조용히 넘어갑니다. */
export async function reportServerError(error: unknown, context: ServerErrorContext) {
  const dsn = serverDsn();
  if (!dsn) return;
  const body = buildServerErrorEnvelope(dsn, error, context, {
    // Sentry의 이벤트 id는 하이픈 없는 32자입니다.
    eventId: crypto.randomUUID().replace(/-/g, ""),
    now: new Date(),
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.NEXT_PUBLIC_RELEASE,
  });
  try {
    await sentry.post(envelopeUrl(dsn), { body });
  } catch {
    // 오류 보고가 실패해도 요청 처리에는 영향을 주지 않습니다.
  }
}
