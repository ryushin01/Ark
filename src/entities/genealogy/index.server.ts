// genealogy 엔티티의 공개 API 가운데 서버에서만 쓰는 것입니다.
// 쓰기(없으면 만들고 있으면 고침)
export { saveGenealogy } from "./api/mutations";
// 읽기와 캐시 이름표
export { GENEALOGY_TAG, getGenealogies, getGenealogy } from "./api/queries";
// 어드민 폼의 입력 규칙과, 계보에 나오는 주소 이름 모으기
export { type GenealogyInput, genealogyInputSchema, slugsIn } from "./model/schema";
