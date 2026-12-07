// genealogy(계보) 엔티티의 공개 API 가운데 브라우저에서도 쓸 수 있는 것입니다.
// 계보에서 가족 찾기, 사람 수 세기
export { countPeople, findRelatives, type Relatives } from "./lib/genealogy";
export type { Genealogy, GenealogyNode, GenealogyUnion } from "./model/types";
