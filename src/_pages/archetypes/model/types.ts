/** 비교하는 신화 전통. pantheonSlug는 `/pantheons/<slug>` 화면과 이어집니다. */
export type TraditionId = "greek" | "norse" | "korean-shamanic";

export type MotifId = "creation" | "flood" | "underworld";

export type TraditionEntry = {
  tradition: TraditionId;
  /** 이야기 이름 (예: 데우칼리온의 홍수) */
  episode: string;
  /** 줄거리 요약 */
  summary: string;
  /** 이야기에 나오는 주요 존재 */
  figures: readonly string[];
  /** 전하는 문헌이나 구송 자료 */
  sources: string;
};

export type Motif = {
  id: MotifId;
  label: string;
  /** 세 전통이 공유하는 원형 한 줄 */
  archetype: string;
  /** 서로 닮은 점 */
  common: readonly string[];
  /** 서로 다른 점 */
  differences: readonly string[];
  entries: readonly TraditionEntry[];
};

export type Tradition = {
  id: TraditionId;
  label: string;
  /** 이 사이트의 신화 계열 화면. 한국 무속은 한국 신화 화면과 잇습니다. */
  pantheonSlug: "greek" | "norse" | "korean";
};
