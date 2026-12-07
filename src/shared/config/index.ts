// shared/config의 공개 API입니다. 다른 곳에서는 `@/shared/config`로만 가져옵니다.
// 기능 플래그
export { features } from "./features";
// 사이트 이름·주소·설명
export { SITE } from "./site";
// 이미지 업로드 제한과 검사 함수
export { describeUploadProblem, UPLOAD } from "./upload";
