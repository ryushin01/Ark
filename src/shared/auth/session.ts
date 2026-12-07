/**
 * 어드민 세션 토큰
 * 값: "{역할}.{만료 시각}.{서명}". 서명은 ADMIN_SESSION_SECRET으로 만든 HMAC-SHA256입니다.
 * 서버에 세션을 저장하지 않고, 쿠키에 든 토큰의 서명만 확인합니다(누가 역할이나 만료를 고치면 서명이 맞지 않게 됩니다).
 * Web Crypto(브라우저·Node·Workers 공통 암호 API)만 써서 proxy와 Server Action 양쪽에서 같은 코드로 검사합니다.
 */

/** 세션 쿠키의 이름 */
export const SESSION_COOKIE = "ark_admin";
/** 세션 유지 시간(초): 24시간. 20시간 이상이면 시간 제한 안내가 필요 없습니다. (KWCAG 6.2.1, WCAG 2.2.1 예외) */
export const SESSION_MAX_AGE = 60 * 60 * 24;

/** admin: 저장 가능 / demo: 둘러보기만 가능 */
export type AdminRole = "admin" | "demo";

/** 확인을 통과한 세션. expiresAt은 만료 시각(ms)입니다. */
export type AdminSession = { role: AdminRole; expiresAt: number };

/** 개발·테스트에서만 쓰는 서명 키. 운영에서는 쓰지 않습니다(아래 getSessionSecret). */
const DEV_SECRET = "ark-dev-only-secret-change-me";

/**
 * 데모 전용 배포(ADMIN_SESSION_SECRET·ADMIN_PASSWORD가 모두 없음, 예: Cloudflare Workers 공개 데모)의 서명 키입니다.
 * 값이 공개되어 있으므로 이 키로는 "demo" 역할만 인정합니다. (아래 verifySessionToken)
 */
const DEMO_ONLY_SECRET = "ark-demo-only-public-secret";

/**
 * 서명 키를 고릅니다.
 * - 운영 환경에서 ADMIN_PASSWORD만 있고 ADMIN_SESSION_SECRET이 없으면 null이고, 로그인을 막습니다.
 * - 개발·테스트가 아닌 환경에서 둘 다 없으면 데모 전용 키를 돌려주어 데모 로그인만 되고, 관리자 로그인은 되지 않습니다.
 * - 관리자 비밀번호(ADMIN_PASSWORD)를 함께 섞어, 비밀번호를 바꾸면 이전에 발급한 세션이 모두 끊깁니다.
 *   (세션을 서버에 저장하지 않으므로 로그아웃만으로는 이미 나간 토큰을 거둘 수 없습니다. 의심되면 비밀번호를 바꿉니다)
 * env를 매개변수로 받아(기본값은 process.env) 테스트에서 환경을 바꿔 가며 확인할 수 있습니다.
 */
export function getSessionSecret(env: Record<string, string | undefined> = process.env) {
  // 개발·테스트가 아니면(NODE_ENV가 비어 있어도) 데모 전용 키입니다. Workers의 proxy 번들은 첫 요청 때 NODE_ENV가 비어 있어,
  // "production일 때만"으로 가르면 요청마다 키가 달라졌습니다.
  const isDevOrTest = env.NODE_ENV === "development" || env.NODE_ENV === "test";
  // 비밀값이 하나도 없는 배포 = 공개 데모
  if (!env.ADMIN_SESSION_SECRET && !env.ADMIN_PASSWORD && !isDevOrTest) return DEMO_ONLY_SECRET;
  // 운영에서는 반드시 ADMIN_SESSION_SECRET이 있어야 하고, 그 밖에서는 개발용 키로 대신합니다.
  const base = env.ADMIN_SESSION_SECRET || (env.NODE_ENV === "production" ? null : DEV_SECRET);
  if (!base) return null;
  // \u0000(널 문자)으로 구분해 붙입니다. 두 값의 경계가 달라도 같은 글자가 되는 일을 막습니다.
  return env.ADMIN_PASSWORD ? `${base}\u0000${env.ADMIN_PASSWORD}` : base;
}

/** 글자 → 바이트 변환기. 한 번 만들어 계속 씁니다. */
const encoder = new TextEncoder();

/** 값에 서명합니다(HMAC-SHA256). 같은 값과 같은 키면 항상 같은 서명이 나오고, 키를 모르면 만들 수 없습니다. */
async function sign(value: string, secret: string) {
  // 글자로 된 키를 Web Crypto가 쓰는 키 객체로 바꿉니다.
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    // 키를 다시 꺼낼 수 없게 하고(false), 서명 용도로만 씁니다.
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  // 바이트를 base64 글자로 바꾼 뒤, 쿠키·주소에 안전한 모양(base64url)으로 고칩니다: + → -, / → _, 끝의 = 제거
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * 두 문자열을 "걸리는 시간이 내용에 따라 달라지지 않게" 비교합니다.
 * `a === b`는 처음 다른 글자에서 바로 멈춥니다. 공격자가 응답 시간을 재면 "몇 글자까지 맞았는지" 추측할 수 있습니다(타이밍 공격).
 * 그래서 끝까지 모든 글자를 비교합니다.
 */
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  // ^(XOR)는 두 값이 다르면 0이 아닌 수가 됩니다. |=(OR)로 쌓으면 한 글자라도 다를 때 diff가 0이 아니게 됩니다.
  for (let index = 0; index < a.length; index += 1)
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}

/** 세션 토큰을 만듭니다. 예) "demo.1765123456789.서명" */
export async function createSessionToken(role: AdminRole, secret: string, now = Date.now()) {
  // 서명할 내용: 역할과 만료 시각
  const payload = `${role}.${now + SESSION_MAX_AGE * 1000}`;
  return `${payload}.${await sign(payload, secret)}`;
}

/** 세션 토큰을 확인합니다. 올바르면 세션을, 아니면 null을 돌려줍니다. */
export async function verifySessionToken(
  token: string | undefined,
  secret: string | null,
  now = Date.now(),
): Promise<AdminSession | null> {
  if (!token || !secret) return null;
  // 점으로 나눠 세 부분을 꺼냅니다.
  const [role, expires, signature] = token.split(".");
  // 역할이 정해진 값이 아니거나 빠진 부분이 있으면 거절합니다. 이 검사 뒤로 role의 타입은 AdminRole로 좁혀집니다.
  if ((role !== "admin" && role !== "demo") || !expires || !signature) return null;
  // 공개된 데모 전용 키로는 저장 권한이 있는 admin 토큰을 인정하지 않습니다.
  if (role === "admin" && secret === DEMO_ONLY_SECRET) return null;
  const expiresAt = Number(expires);
  // 숫자가 아니거나 이미 만료됐으면 거절합니다.
  if (!Number.isFinite(expiresAt) || expiresAt <= now) return null;
  // 같은 내용에 우리가 다시 서명해 보고, 토큰의 서명과 같은지 봅니다.
  const expected = await sign(`${role}.${expires}`, secret);
  return safeEqual(signature, expected) ? { role, expiresAt } : null;
}

/**
 * 비밀번호가 맞는지 확인합니다.
 * 비밀번호를 그대로 비교하지 않고 "서명한 값끼리" 비교합니다. 서명은 길이가 항상 같으므로,
 * 입력의 길이·내용에 따른 응답 시간 차이가 사라집니다.
 */
export async function isPasswordCorrect(
  input: string,
  expected: string | undefined,
  secret: string,
) {
  // 비밀번호를 설정하지 않은 배포에서는 어떤 입력도 틀린 것입니다.
  if (!expected) return false;
  // 두 서명을 동시에 만듭니다.
  const [a, b] = await Promise.all([sign(input, secret), sign(expected, secret)]);
  return safeEqual(a, b);
}
