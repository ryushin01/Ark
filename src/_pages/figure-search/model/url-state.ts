import { FIGURE_KINDS, type FigureKind } from "@/entities/figure";
import { type Continent, CONTINENTS } from "@/entities/pantheon";

import { type Sort, SORTS } from "./search";

/** 찾기 화면의 상태: 검색어, 두 가지 거르기, 정렬. 이 값이 주소(?q=&continent=&kind=&sort=)에 그대로 실립니다. */
export type SearchState = {
  query: string;
  continent: Continent | "all";
  kind: FigureKind | "all";
  sort: Sort;
};

/** 아무것도 고르지 않은 처음 상태 */
export const INITIAL_SEARCH: SearchState = {
  query: "",
  continent: "all",
  kind: "all",
  sort: "default",
};

/**
 * 값이 목록 안에 있는지 확인하는 타입 가드입니다.
 * 반환 타입 `value is T` 덕분에, true인 가지에서는 TypeScript가 value를 그 목록의 타입으로 알아봅니다.
 * 주소의 값은 누구나 바꿀 수 있는 "외부 입력"이므로 단언(as)하지 않고 실제로 검사합니다.
 */
const isOneOf = <T extends string>(list: readonly T[], value: string | null): value is T => {
  // T[]를 string[]으로 넓혀 두면 string인 value로 includes를 부를 수 있습니다.
  const values: readonly string[] = list;
  return value !== null && values.includes(value);
};

/** 주소의 ?q=&continent=&kind=&sort= 를 읽습니다. 모르는 값은 기본값으로 둡니다. */
export function parseSearch(search: string): SearchState {
  // URLSearchParams: "?q=천둥&kind=god" 같은 글자를 이름별로 꺼내 쓸 수 있게 해 주는 표준 도구입니다.
  const params = new URLSearchParams(search);
  const continent = params.get("continent");
  const kind = params.get("kind");
  const sort = params.get("sort");
  return {
    query: params.get("q") ?? "",
    continent: isOneOf(CONTINENTS, continent) ? continent : "all",
    kind: isOneOf(FIGURE_KINDS, kind) ? kind : "all",
    sort: isOneOf(SORTS, sort) ? sort : "default",
  };
}

/** 이 화면이 쓰는 주소 값의 이름들 */
const KEYS = ["q", "continent", "kind", "sort"];

/**
 * 기본값은 빼고 주소 뒤에 붙일 문자열을 만듭니다. (예: "?q=천둥&kind=monster")
 * current를 주면 검색과 상관없는 다른 값은 그대로 둡니다.
 * 검색어는 입력한 그대로(공백만 있어도) 둡니다. 입력창이 주소의 값을 다시 읽으므로, 공백을 지우면 띄어쓰기를 칠 수 없습니다.
 */
export function toSearch({ query, continent, kind, sort }: SearchState, current = "") {
  const params = new URLSearchParams(current);
  // 우리 값을 먼저 지우고, 기본값이 아닌 것만 다시 넣습니다. 그래야 주소가 짧게 유지됩니다.
  KEYS.forEach((key) => params.delete(key));
  if (query) params.set("q", query);
  if (continent !== "all") params.set("continent", continent);
  if (kind !== "all") params.set("kind", kind);
  if (sort !== "default") params.set("sort", sort);
  // toString이 한글·공백을 주소에 안전한 모양으로 바꿔 줍니다.
  const text = params.toString();
  return text ? `?${text}` : "";
}
