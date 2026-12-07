// 계보는 "사람 → 혼인들 → 자식들 → (다시 사람)"으로 이어지는 나무 구조입니다.
// 타입이 자기 자신을 다시 가리키는 것(재귀 타입)으로 이 구조를 그대로 나타냅니다.

/** 계보 속 한 사람. Ark에 있는 신·인물이면 slug로 그 화면에 이어집니다. */
export type GenealogyNode = {
  name: string;
  nameEn: string;
  /** Ark에 화면이 있는 신·인물이면 그 주소 이름 */
  slug?: string;
  /** 문헌마다 다른 전승이나 짧은 설명 */
  note?: string;
  /** 혼인(배우자와 자식). 배우자 없이 낳은 자식은 partner가 null입니다. */
  unions?: GenealogyUnion[];
};

/** 혼인 하나: 배우자와 그 사이의 자식들 */
export type GenealogyUnion = {
  partner: GenealogyNode | null;
  children: GenealogyNode[];
  note?: string;
};

/** 한 신화 계열의 계보 */
export type Genealogy = {
  pantheonSlug: string;
  /** 따른 문헌 */
  source: string;
  /** 맨 위 세대의 사람들 */
  roots: GenealogyNode[];
};
