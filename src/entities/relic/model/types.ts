/** 유물의 갈래. 배열 하나에서 타입까지 만듭니다. */
export const RELIC_KINDS = ["weapon", "armor", "ornament", "tool", "treasure"] as const;
export type RelicKind = (typeof RELIC_KINDS)[number];

/** 화면에 보일 갈래 이름 */
export const RELIC_KIND_LABEL: Record<RelicKind, string> = {
  weapon: "무기",
  armor: "갑옷·방패",
  ornament: "장신구",
  tool: "도구·악기",
  treasure: "보물",
};

/**
 * 어드민의 그림 고르기에서 "그림 없음"을 뜻하는 값입니다. (Radix Select는 빈 값을 쓸 수 없어 따로 정합니다)
 * 입력 규칙(schema.ts)이 아니라 여기에 두는 이유: 폼(브라우저)도 이 값을 쓰는데, schema.ts에서 가져오면
 * 검증 라이브러리 zod(gzip 31 kB)까지 브라우저 묶음에 딸려 옵니다. 이 파일에는 가져오는 것이 없어 가볍습니다.
 */
export const NO_IMAGE = "none";

/**
 * 신화 속 유물: 신·영웅이 지니거나 다툰 물건
 * 힘(power)만이 아니라 어떻게 생겨났는지(origin), 그 힘이 무엇을 치르게 했는지(price)를 함께 적습니다.
 */
export type Relic = {
  /** 주소 이름. /vault/{slug}의 그 부분이며 기본 키입니다. */
  slug: string;
  name: string;
  nameEn: string;
  kind: RelicKind;
  /** 지닌 이·관련 인물 (Ark의 신·인물 slug). 첫 번째가 대표 주인입니다. */
  figureSlugs: string[];
  /** 만든 이와 얻게 된 경위 */
  origin: string;
  /** 지닌 힘 */
  power: string;
  /** 이 유물 때문에 치른 대가. 전하지 않으면 null */
  price: string | null;
  /** 전하는 문헌 */
  source: string;
  /** 그림으로 쓸 소장 자료 id. 없으면 null */
  exhibitId: string | null;
  /** 전시 순서 */
  order: number;
};
