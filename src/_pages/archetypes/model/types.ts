/** 비교하는 신화 전통의 이름표입니다. 정해진 값만 쓸 수 있는 유니온 타입입니다. */
export type TraditionId = "greek" | "norse" | "korean-shamanic" | "mesopotamian" | "hindu";

/** 비교하는 모티프(되풀이되는 이야기 틀): 창세, 인류의 기원, 신들의 다툼, 홍수, 저승 */
export type MotifId = "creation" | "human" | "contest" | "flood" | "underworld";

/** 한 전통이 한 모티프를 전하는 이야기 */
export type TraditionEntry = {
  tradition: TraditionId;
  /** 이야기 이름 (예: 데우칼리온의 홍수) */
  episode: string;
  /** 줄거리 요약 */
  summary: string;
  /** 이야기에 나오는 주요 존재. readonly: 이 배열은 읽기만 하고 고치지 않습니다. */
  figures: readonly string[];
  /** 전하는 문헌이나 구송 자료 */
  sources: string;
};

/** 모티프 하나와, 전통마다 하나씩의 이야기 */
export type Motif = {
  id: MotifId;
  label: string;
  /** 여러 전통이 공유하는 원형 한 줄 */
  archetype: string;
  /** 서로 닮은 점 */
  common: readonly string[];
  /** 서로 다른 점 */
  differences: readonly string[];
  entries: readonly TraditionEntry[];
};

/** 신화 전통 하나 */
export type Tradition = {
  id: TraditionId;
  label: string;
  /** 이 사이트의 신화 계열 화면(`/pantheons/<slug>`). 한국 무속은 한국 신화 화면과 잇습니다. */
  pantheonSlug: "greek" | "norse" | "korean" | "mesopotamian" | "hindu";
};
