// relic 엔티티의 공개 API 가운데 서버에서만 쓰는 것입니다.
// 쓰기
export { createRelic, deleteRelic, updateRelic } from "./api/mutations";
// 읽기와 캐시 이름표
export { getRelic, getRelics, RELIC_TAG } from "./api/queries";
// 서버 액션이 한 줄로 가져올 수 있게 입력 규칙과 타입도 함께 내보냅니다.
export { type RelicInput, relicInputSchema } from "./model/schema";
export { NO_IMAGE, type Relic, RELIC_KIND_LABEL, RELIC_KINDS, type RelicKind } from "./model/types";
