// figure(신·인물) 엔티티의 공개 API 가운데 브라우저에서도 쓸 수 있는 것입니다(타입, 이름표, 순수 함수).
// 탈것·동반자 관계
export { type Bond, type BondRelation, type BondRow, findBonds } from "./model/bonds";
// 신의 분야(맡은 일의 종류)
export { DEITY_FIELDS, type DeityField, type DeityFieldId, fieldsOf } from "./model/fields";
// 신·인물의 타입과 분류·등급 이름
export {
  type Figure,
  FIGURE_KIND_LABEL,
  FIGURE_KINDS,
  type FigureKind,
  kindLabel,
  MONSTER_GRADE_LABEL,
  MONSTER_GRADES,
  type MonsterGrade,
} from "./model/types";
