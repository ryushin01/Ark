// shared/lib 가운데 "서버에서만" 쓰는 것의 공개 API입니다.
// index.ts와 나눠 둔 이유: 이 함수들은 server-only를 가져오므로, 브라우저 코드가 실수로 가져오면 빌드가 실패합니다.
// 어드민 저장·삭제 마무리(캐시 갱신 + 목록으로 이동)
export { finishAdminAction } from "./form/admin-action.server";
// 오류 수집: 브라우저가 보낸 묶음을 Sentry로 넘기기, 서버 오류 보내기
export { forwardEnvelope, reportServerError } from "./monitoring/server";
