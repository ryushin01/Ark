/**
 * Sentry envelope 다루기 (서버 전용, 외부 의존 없음)
 * envelope은 Sentry가 받는 전송 묶음의 형식으로, "줄마다 JSON 하나"인 글자입니다(첫 줄이 머리).
 * - 터널: 브라우저가 같은 출처(/api/monitoring)로 보낸 envelope을 Sentry로 넘깁니다. CSP의 connect-src 'self'를 그대로 지킵니다.
 * - 서버 오류: onRequestError에서 잡은 오류를 envelope으로 만들어 보냅니다. @sentry/nextjs 없이 fetch 한 번으로 보냅니다.
 */

/** DSN(Sentry 프로젝트 주소)을 풀어 놓은 모양. 예) https://공개키@o123.ingest.sentry.io/456 */
export type Dsn = { host: string; projectId: string; publicKey: string; url: string };

/** DSN 문자열을 풉니다. 잘못된 값이면 null을 돌려줍니다. */
export function parseDsn(dsn: string | undefined): Dsn | null {
  // 환경 변수가 없으면 모니터링을 끈 것입니다.
  if (!dsn) return null;
  // new URL은 주소가 아니면 예외를 던지므로 try로 감쌉니다.
  try {
    const url = new URL(dsn);
    // 경로("/456/")에서 앞뒤 빗금을 떼면 프로젝트 번호입니다.
    const projectId = url.pathname.replace(/^\/+|\/+$/g, "");
    // https여야 하고, 공개 키(@ 앞)가 있어야 하고, 프로젝트 번호가 숫자여야 합니다.
    if (url.protocol !== "https:" || !url.username || !/^\d+$/.test(projectId)) return null;
    return { host: url.host, projectId, publicKey: url.username, url: dsn };
  } catch {
    return null;
  }
}

/** 이 DSN의 envelope 수신 주소 */
export const envelopeUrl = (dsn: Dsn) => `https://${dsn.host}/api/${dsn.projectId}/envelope/`;

/** 터널이 받을 envelope 크기 상한(바이트). Sentry의 한 envelope 압축 전 상한보다 작게 둡니다. */
export const MAX_ENVELOPE_BYTES = 200 * 1024;

/**
 * envelope 머리(첫 줄)에서 dsn 글자를 꺼냅니다. 모양이 다르면 null입니다.
 * JSON.parse의 결과는 무엇이든 될 수 있으므로 unknown으로 받아, 객체인지 → dsn 속성이 있는지 → 글자인지 차례로 좁힙니다.
 * 이렇게 확인하면 타입 단언(as) 없이도 TypeScript가 `value.dsn`을 글자로 알아봅니다.
 */
function headerDsn(value: unknown): string | null {
  if (typeof value !== "object" || value === null || !("dsn" in value)) return null;
  return typeof value.dsn === "string" ? value.dsn : null;
}

/**
 * 터널로 받은 envelope이 우리 DSN으로 가는지 확인합니다.
 * 다른 DSN이면 거절해, 이 경로가 아무 Sentry 프로젝트로나 보내 주는 중계기가 되지 않게 합니다.
 */
export function checkEnvelope(body: string, allowed: Dsn): boolean {
  // 첫 줄만 잘라 냅니다. split에 개수 제한(1)을 주면 본문 전체를 나누지 않습니다.
  const [header = ""] = body.split("\n", 1);
  try {
    // JSON으로 풀어 머리의 dsn을 꺼냅니다. 없으면 거절합니다.
    const raw = headerDsn(JSON.parse(header));
    if (raw === null) return false;
    const dsn = parseDsn(raw);
    // 호스트·프로젝트·공개 키가 모두 같아야 우리 것입니다. `!!`는 값을 true/false로 바꿉니다.
    return (
      !!dsn &&
      dsn.host === allowed.host &&
      dsn.projectId === allowed.projectId &&
      dsn.publicKey === allowed.publicKey
    );
  } catch {
    // JSON이 아니면 거절합니다.
    return false;
  }
}

/** 서버 오류가 "어느 요청에서" 났는지에 대한 정보 */
export type ServerErrorContext = {
  /** 요청 경로. 쿼리 문자열은 보내기 전에 지웁니다. */
  path: string;
  method: string;
  /** 라우트 파일 경로. 예) /figures/[slug] */
  routePath?: string;
  /** render, route, action 등 */
  routeType?: string;
  renderSource?: string;
};

/** Sentry가 받는 호출 스택의 한 칸 */
type Frame = { function?: string; filename?: string; lineno?: number; colno?: number };

/**
 * V8(Node·Chrome)의 스택 문자열을 Sentry 프레임으로 바꿉니다.
 * 스택의 한 줄은 "    at 함수이름 (파일:줄:칸)" 또는 "    at 파일:줄:칸" 모양입니다.
 */
export function parseStack(stack: string | undefined): Frame[] {
  if (!stack) return [];
  const frames: Frame[] = [];
  // 첫 줄은 오류 메시지라 건너뛰고(slice(1)), 너무 길면 50줄까지만 봅니다.
  for (const line of stack.split("\n").slice(1, 51)) {
    // (.+?) \( : 함수 이름(없을 수 있음), (.+?):(\d+):(\d+) : 파일·줄·칸
    const match = /^\s*at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?$/.exec(line);
    // 모양이 다른 줄은 건너뜁니다.
    if (!match) continue;
    // 구조 분해: 첫 칸(전체 일치)은 버리고 묶음들만 이름을 붙여 꺼냅니다.
    const [, fn, filename, lineno, colno] = match;
    frames.push({
      function: fn || "<anonymous>",
      filename,
      lineno: Number(lineno),
      colno: Number(colno),
    });
  }
  // V8은 최근 호출부터 적지만 Sentry는 오래된 호출부터 받으므로 뒤집습니다.
  return frames.reverse();
}

/** Next.js가 서버 오류에 붙여 주는 digest(오류를 찾는 짧은 번호)를 꺼냅니다. 없으면 undefined입니다. */
function digestOf(error: unknown) {
  // `in`으로 속성이 있는지 확인하면 TypeScript가 그 속성을 읽도록 허락합니다(단언 없이).
  return typeof error === "object" && error !== null && "digest" in error
    ? String(error.digest)
    : undefined;
}

/**
 * 서버 오류 하나를 envelope 문자열로 만듭니다.
 * 요청 헤더·쿠키·쿼리 문자열은 넣지 않습니다. 오류 내용과 어느 경로에서 났는지만 보냅니다.
 */
export function buildServerErrorEnvelope(
  dsn: Dsn,
  error: unknown,
  context: ServerErrorContext,
  // 시각과 id를 밖에서 받습니다. 테스트에서 고정된 값을 넣어 결과를 그대로 비교할 수 있습니다.
  options: { eventId: string; now: Date; environment?: string; release?: string },
): string {
  // throw는 무엇이든 던질 수 있으므로(글자, 객체…) Error가 아니면 Error로 감쌉니다.
  const err = error instanceof Error ? error : new Error(String(error));
  const digest = digestOf(error);
  const frames = parseStack(err.stack);
  // ?나 # 뒤는 잘라 냅니다(검색어·토큰이 새지 않게).
  const [path = ""] = context.path.split(/[?#]/);
  const timestamp = options.now.toISOString();

  // Sentry 이벤트 본문입니다. 필드 이름은 Sentry가 정한 것이라 snake_case를 그대로 씁니다.
  const event = {
    event_id: options.eventId,
    timestamp,
    platform: "node",
    level: "error",
    environment: options.environment,
    release: options.release,
    // 어느 화면의 오류인지 묶어 보는 기준. 라우트 경로가 있으면 그것을 씁니다.
    transaction: context.routePath ?? path,
    tags: {
      runtime: "server",
      method: context.method,
      // 값이 있을 때만 키를 넣는 관용구: 조건이 거짓이면 빈 객체를 펼쳐 아무것도 더하지 않습니다.
      ...(context.routeType ? { route_type: context.routeType } : {}),
      ...(context.renderSource ? { render_source: context.renderSource } : {}),
      ...(digest ? { digest } : {}),
    },
    request: { url: path, method: context.method },
    exception: {
      values: [
        {
          type: err.name,
          value: err.message,
          // handled: false → 아무도 잡지 못한 오류라는 표시
          mechanism: { type: "onRequestError", handled: false },
          ...(frames.length ? { stacktrace: { frames } } : {}),
        },
      ],
    },
  };

  // envelope = 머리 줄 + 항목 종류 줄 + 항목 본문 줄
  return [
    JSON.stringify({ event_id: options.eventId, sent_at: timestamp, dsn: dsn.url }),
    JSON.stringify({ type: "event" }),
    JSON.stringify(event),
  ].join("\n");
}
