// shared/auth의 공개 API 가운데 "서버에서만" 쓰는 것입니다(쿠키·헤더·DB를 읽습니다).
// 로그인 시도 제한
export {
  clearFailures,
  countRecentFailures,
  getClientKey,
  MAX_FAILURES,
  pruneLoginAttempts,
  recordFailure,
  WINDOW_MINUTES,
} from "./login-throttle.server";
// 지금 요청의 세션 읽기와 저장 권한 검사
export { checkWritePermission, getAdminSession } from "./session.server";
