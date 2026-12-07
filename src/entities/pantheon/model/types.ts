/** 신화가 전해진 대륙. 홈의 계열 목록과 신 찾기를 거를 때 씁니다. 배열 하나에서 타입까지 만듭니다. */
export const CONTINENTS = ["asia", "europe", "africa", "americas", "oceania"] as const;

/** "asia" | "europe" | "africa" | "americas" | "oceania" */
export type Continent = (typeof CONTINENTS)[number];

/** 화면에 보일 대륙 이름 */
export const CONTINENT_LABEL: Record<Continent, string> = {
  asia: "아시아",
  europe: "유럽",
  africa: "아프리카",
  americas: "아메리카",
  oceania: "오세아니아",
};

/** 신화 계열 (예: 그리스 신화) */
export type Pantheon = {
  /** 주소 이름. /pantheons/{slug}의 그 부분이며 기본 키입니다. */
  slug: string;
  name: string;
  nameEn: string;
  /** 신화가 전해진 지역 */
  region: string;
  continent: Continent;
  /** 가장 이른 주요 문헌 */
  earliestSource: string;
  /** 문헌 시기 표기 (예: "기원전 8세기") */
  eraLabel: string;
  /** 정렬용 연도. 기원전은 음수 */
  eraYear: number;
  /** 한 줄 소개 */
  summary: string;
  /** 소개 문단들 */
  description: string[];
  /** 대표 이미지로 쓸 자료 id */
  coverExhibitId: string;
};
