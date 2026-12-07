import { RELIC_KINDS, type RelicKind } from "@/entities/relic";
import { includesKorean, normalize } from "@/shared/lib";

/**
 * 전시실 거르기의 상태: 찾는 말, 갈래(무기·보물…), 신화 계열.
 * 이 값이 주소(?q=&kind=&pantheon=)에 그대로 실려, 거른 화면을 공유하거나 상세에서 뒤로 돌아와도 유지됩니다.
 */
export type VaultFilter = {
  query: string;
  kind: RelicKind | "all";
  /** 계열 묶음의 열쇠(예: "norse", "other"). 고르지 않았으면 "all" */
  pantheon: string;
};

/** 아무것도 거르지 않은 처음 상태 */
export const NO_FILTER: VaultFilter = { query: "", kind: "all", pantheon: "all" };

/** 거르기에 필요한 유물 한 점의 값. 캔버스 타일과 전시 목록이 함께 씁니다. */
export type Filterable = {
  kind: RelicKind;
  /** 이 유물이 속한 계열 묶음의 열쇠 */
  pantheon: string;
  /** 찾을 때 견줄 말들: 이름(한글·영문), 갈래 이름, 계열 이름, 지닌 이의 이름 */
  keywords: string[];
};

/**
 * 값이 갈래 목록 안에 있는지 확인하는 타입 가드입니다.
 * 주소의 값은 누구나 바꿀 수 있는 외부 입력이라, 단언(as)하지 않고 실제로 검사합니다.
 */
const isRelicKind = (value: string | null): value is RelicKind => {
  // RelicKind[]를 string[]으로 넓혀 두면 string인 value로 includes를 부를 수 있습니다.
  const kinds: readonly string[] = RELIC_KINDS;
  return value !== null && kinds.includes(value);
};

/**
 * 주소의 ?q=&kind=&pantheon= 을 읽습니다. 모르는 값은 "거르지 않음"으로 둡니다.
 * pantheons: 지금 전시실에 있는 계열 묶음의 열쇠들. 여기에 없는 계열이 주소에 있으면 무시합니다.
 */
export function parseFilter(search: string, pantheons: readonly string[]): VaultFilter {
  const params = new URLSearchParams(search);
  const kind = params.get("kind");
  const pantheon = params.get("pantheon");
  return {
    query: params.get("q") ?? "",
    kind: isRelicKind(kind) ? kind : "all",
    pantheon: pantheon !== null && pantheons.includes(pantheon) ? pantheon : "all",
  };
}

/** 이 화면이 쓰는 주소 값의 이름들 */
const KEYS = ["q", "kind", "pantheon"];

/**
 * 기본값은 빼고 주소 뒤에 붙일 문자열을 만듭니다. (예: "?q=검&kind=weapon")
 * current를 주면 거르기와 상관없는 다른 값은 그대로 둡니다.
 */
export function toSearch({ query, kind, pantheon }: VaultFilter, current = "") {
  const params = new URLSearchParams(current);
  // 우리 값을 먼저 지우고, 기본값이 아닌 것만 다시 넣어 주소를 짧게 유지합니다.
  KEYS.forEach((key) => params.delete(key));
  if (query) params.set("q", query);
  if (kind !== "all") params.set("kind", kind);
  if (pantheon !== "all") params.set("pantheon", pantheon);
  const text = params.toString();
  return text ? `?${text}` : "";
}

/** 지금 무엇이든 거르고 있는지. 공백만 친 검색어는 거르는 것으로 치지 않습니다. */
export const isFiltering = ({ query, kind, pantheon }: VaultFilter) =>
  normalize(query) !== "" || kind !== "all" || pantheon !== "all";

/** 찾는 말이 유물의 견줄 말 가운데 하나에라도 들어 있는지 봅니다(초성·입력 중인 글자 포함). */
export function matchesQuery(item: Filterable, query: string) {
  const needle = normalize(query);
  // 찾는 말이 비었으면 모두 맞습니다.
  if (!needle) return true;
  return item.keywords.some((keyword) => includesKorean(normalize(keyword), needle));
}

/** 유물이 세 조건(찾는 말·갈래·계열)을 모두 만족하는지 봅니다. */
export const matchesFilter = (item: Filterable, { query, kind, pantheon }: VaultFilter) =>
  (kind === "all" || item.kind === kind) &&
  (pantheon === "all" || item.pantheon === pantheon) &&
  matchesQuery(item, query);
