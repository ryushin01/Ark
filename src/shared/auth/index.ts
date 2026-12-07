// shared/auth의 공개 API 가운데 "어디서든" 쓸 수 있는 것입니다.
// Web Crypto만 쓰는 순수 함수들이라 proxy(요청을 먼저 받는 곳)와 Server Action이 같은 코드를 씁니다.
export {
  type AdminRole,
  type AdminSession,
  createSessionToken,
  getSessionSecret,
  isPasswordCorrect,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  verifySessionToken,
} from "./session";
