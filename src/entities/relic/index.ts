// relic(신화 속 유물) 엔티티의 공개 API 가운데 브라우저에서도 쓸 수 있는 것입니다.
// 한 신의 유물 고르기, 앞뒤 유물 찾기
export { neighborsOf, relicsOf } from "./lib/relics";
// 입력값의 타입. `export type`은 빌드하면 사라지므로 zod가 브라우저 묶음에 들어오지 않습니다.
// 입력 규칙 자체(relicInputSchema)는 서버 액션만 쓰므로 index.server.ts에서만 내보냅니다.
export type { RelicInput } from "./model/schema";
// 유물의 타입과 갈래 이름, "그림 없음" 값 (어드민 폼이 브라우저에서도 씁니다)
export { NO_IMAGE, type Relic, RELIC_KIND_LABEL, RELIC_KINDS, type RelicKind } from "./model/types";
