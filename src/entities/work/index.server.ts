// work 엔티티의 공개 API 가운데 서버에서만 쓰는 것입니다.
// 쓰기(작품 정보와 이미지 목록은 따로 고칩니다)
export {
  changeWorkImages,
  createWork,
  deleteWork,
  setWorkImages,
  updateWork,
} from "./api/mutations";
// 읽기와 캐시 이름표
export { getPublishedWorks, getWork, getWorks, getWorksByFigure, WORK_TAG } from "./api/queries";
// 어드민 폼의 입력 규칙
export { type WorkInput, workInputSchema } from "./model/schema";
