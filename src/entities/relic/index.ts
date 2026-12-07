// relic(신화 속 유물) 엔티티의 공개 API 가운데 브라우저에서도 쓸 수 있는 것입니다.
// 한 신의 유물 고르기, 앞뒤 유물 찾기
export { neighborsOf, relicsOf } from "./lib/relics";
// 입력 규칙과 "그림 없음" 값 (어드민 폼이 브라우저에서도 씁니다)
export { NO_IMAGE, type RelicInput, relicInputSchema } from "./model/schema";
// 유물의 타입과 갈래 이름
export { type Relic, RELIC_KIND_LABEL, RELIC_KINDS, type RelicKind } from "./model/types";
