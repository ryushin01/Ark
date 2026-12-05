/**
 * 어드민 세션 토큰
 * 값: "{역할}.{만료 시각}.{서명}". 서명은 ADMIN_SESSION_SECRET으로 만든 HMAC-SHA256입니다.
 * Web Crypto만 써서 proxy와 Server Action 양쪽에서 같은 코드로 검사합니다.
 */
export const SESSION_COOKIE = "ark_admin";
/** 세션 24시간. 20시간 이상이면 시간 제한 안내가 필요 없습니다. (KWCAG 6.2.1, WCAG 2.2.1 예외) */
export const SESSION_MAX_AGE = 60 * 60 * 24;

/** admin: 저장 가능 / demo: 둘러보기만 가능 */
export type AdminRole = "admin" | "demo";

export type AdminSession = { role: AdminRole; expiresAt: number };

const DEV_SECRET = "ark-dev-only-secret-change-me";

/**
 * 데모 전용 배포(ADMIN_SESSION_SECRET·ADMIN_PASSWORD가 모두 없음, 예: Cloudflare Workers 공개 데모)의 서명 키.
 * 값이 공개되어 있으므로 이 키로는 "demo" 역할만 인정합니다. (아래 verifySessionToken)
 */
const DEMO_ONLY_SECRET = "ark-demo-only-public-secret";

/**
 * 서명 키. 운영 환경에서 ADMIN_PASSWORD만 있고 ADMIN_SESSION_SECRET이 없으면 null이고, 로그인을 막습니다.
 * 개발·테스트가 아닌 환경에서 둘 다 없으면 데모 전용 키를 돌려주어 데모 로그인만 되고, 관리자 로그인은 되지 않습니다.
 * 관리자 비밀번호(ADMIN_PASSWORD)를 함께 섞어, 비밀번호를 바꾸면 이전에 발급한 세션이 모두 끊깁니다.
 * (세션을 서버에 저장하지 않으므로 로그아웃만으로는 이미 나간 토큰을 거둘 수 없습니다. 의심되면 비밀번호를 바꿉니다)
 */
export function getSessionSecret(env: Record<string, string | undefined> = process.env) {
  // 개발·테스트가 아니면(NODE_ENV가 비어 있어도) 데모 전용 키입니다. Workers의 proxy 번들은 첫 요청 때 NODE_ENV가 비어 있어,
  // "production일 때만"으로 가르면 요청마다 키가 달라졌습니다.
  const isDevOrTest = env.NODE_ENV === "development" || env.NODE_ENV === "test";
  if (!env.ADMIN_SESSION_SECRET && !env.ADMIN_PASSWORD && !isDevOrTest) return DEMO_ONLY_SECRET;
  const base = env.ADMIN_SESSION_SECRET || (env.NODE_ENV === "production" ? null : DEV_SECRET);
  if (!base) return null;
  return env.ADMIN_PASSWORD ? `${base}\u0000${env.ADMIN_PASSWORD}` : base;
}

const encoder = new TextEncoder();

async function sign(value: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** 길이가 같은 두 문자열을 시간 차이 없이 비교합니다. */
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1)
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}

export async function createSessionToken(role: AdminRole, secret: string, now = Date.now()) {
  const payload = `${role}.${now + SESSION_MAX_AGE * 1000}`;
  return `${payload}.${await sign(payload, secret)}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string | null,
  now = Date.now(),
): Promise<AdminSession | null> {
  if (!token || !secret) return null;
  const [role, expires, signature] = token.split(".");
  if ((role !== "admin" && role !== "demo") || !expires || !signature) return null;
  // 공개된 데모 전용 키로는 저장 권한이 있는 admin 토큰을 인정하지 않습니다.
  if (role === "admin" && secret === DEMO_ONLY_SECRET) return null;
  const expiresAt = Number(expires);
  if (!Number.isFinite(expiresAt) || expiresAt <= now) return null;
  const expected = await sign(`${role}.${expires}`, secret);
  return safeEqual(signature, expected) ? { role, expiresAt } : null;
}

/** 비밀번호를 서명한 값끼리 비교해, 길이·내용에 따른 응답 시간 차이를 없앱니다. */
export async function isPasswordCorrect(
  input: string,
  expected: string | undefined,
  secret: string,
) {
  if (!expected) return false;
  const [a, b] = await Promise.all([sign(input, secret), sign(expected, secret)]);
  return safeEqual(a, b);
}
