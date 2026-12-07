/**
 * 원형 비교에서 견주는 신화 전통의 이름표들. 배열 하나에서 타입까지 만듭니다.
 * 전통은 화면의 열 구성과 각 신화 계열 화면으로 가는 링크를 정하므로 코드에 고정해 둡니다.
 * (어드민에서 고치는 것은 모티프와 그 안의 이야기입니다)
 */
export const TRADITION_IDS = [
  "greek",
  "norse",
  "korean-shamanic",
  "mesopotamian",
  "hindu",
] as const;
export type TraditionId = (typeof TRADITION_IDS)[number];

/** 신화 전통 하나 */
export type Tradition = {
  id: TraditionId;
  label: string;
  /** 이 사이트의 신화 계열 화면(`/pantheons/<slug>`). 한국 무속은 한국 신화 화면과 잇습니다. */
  pantheonSlug: string;
};

/** 화면에 놓이는 순서대로의 전통 목록 */
export const TRADITIONS: readonly Tradition[] = [
  { id: "greek", label: "그리스", pantheonSlug: "greek" },
  { id: "norse", label: "북유럽", pantheonSlug: "norse" },
  { id: "korean-shamanic", label: "한국 무속", pantheonSlug: "korean" },
  { id: "mesopotamian", label: "메소포타미아", pantheonSlug: "mesopotamian" },
  { id: "hindu", label: "인도", pantheonSlug: "hindu" },
];

/** 한 전통이 한 모티프를 전하는 이야기 */
export type TraditionEntry = {
  tradition: TraditionId;
  /** 이야기 이름 (예: 데우칼리온의 홍수) */
  episode: string;
  /** 줄거리 요약 */
  summary: string;
  /** 이야기에 나오는 주요 존재 */
  figures: string[];
  /** 전하는 문헌이나 구송 자료 */
  sources: string;
};

/** 모티프(되풀이되는 이야기 틀) 하나와, 전통마다 하나씩의 이야기 */
export type Motif = {
  /** 주소 이름이자 기본 키 (예: creation, flood) */
  slug: string;
  /** 화면에 보일 이름 (예: 창세) */
  label: string;
  /** 여러 전통이 공유하는 원형 한 줄 */
  archetype: string;
  /** 서로 닮은 점 */
  common: string[];
  /** 서로 다른 점 */
  differences: string[];
  /** 전통마다 하나씩, TRADITIONS와 같은 순서 */
  entries: TraditionEntry[];
  /** 화면에 놓이는 순서 */
  order: number;
};
