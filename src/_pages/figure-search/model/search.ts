// 한글 초성·입력 중 글자까지 맞춰 주는 공용 찾기 도우미입니다(비밀 전시실의 찾기도 같은 것을 씁니다).
import { matchRange, normalize } from "@/shared/lib";

import type { FigureKind } from "@/entities/figure";
import type { Continent } from "@/entities/pantheon";
import type { CardMatch, FigureCard } from "@/widgets/figure-grid";

/**
 * 찾기 대상 한 명입니다. 카드에 보일 정보(FigureCard)에 찾을 때 쓰는 정보를 `&`로 더했습니다.
 * 그래서 걸러 낸 결과를 그대로 카드 목록에 넘길 수 있습니다.
 */
export type SearchItem = FigureCard & {
  domains: string[];
  pantheonName: string;
  continent: Continent;
  kind: FigureKind;
  /** 지니거나 관련된 유물 이름(한글·영문). "묠니르"로 토르를 찾습니다. */
  relics: string[];
  /** 맡은 분야 이름. "태양과 빛"처럼 영역 낱말과 다른 말로도 찾습니다. */
  fields: string[];
};

/**
 * 검색어가 이 사람의 어느 글에서 맞았는지 찾습니다. 맞은 곳이 없으면 null입니다.
 * 카드에 보이는 글(이름·영문 이름·별칭)을 먼저 보고, 없으면 카드에 보이지 않는 글(영역·분야·유물·계열·분류)을 봅니다.
 * 돌려준 값(CardMatch)을 카드 목록에 넘기면, 보이는 글은 그 자리에서 강조하고 보이지 않는 글은
 * "영역 · 천둥"처럼 한 줄을 덧붙여 "왜 찾아졌는지"를 보여 줍니다.
 */
export function findMatch(item: SearchItem, query: string): CardMatch | null {
  // 카드에 이미 보이는 글
  for (const where of ["name", "nameEn", "epithet"] as const) {
    const range = matchRange(item[where], query);
    if (range) return { where, range };
  }
  // 카드에 보이지 않는 글: [이름표, 글] 쌍을 차례로 봅니다.
  const hidden: [label: string, text: string][] = [
    ...item.domains.map((domain): [string, string] => ["영역", domain]),
    ...item.fields.map((field): [string, string] => ["분야", field]),
    ...item.relics.map((relic): [string, string] => ["유물", relic]),
    ["계열", item.pantheonName],
    ["분류", item.kindLabel],
  ];
  for (const [label, text] of hidden) {
    const range = matchRange(text, query);
    if (range) return { where: "extra", label, text, range };
  }
  return null;
}

/** 이름(한글·영문), 별칭, 분류, 관장 영역, 계열 이름, 유물 이름 가운데 하나라도 검색어와 맞으면 맞습니다. */
export function matches(item: SearchItem, query: string) {
  // 검색어가 비었으면 모두 맞고, 아니면 맞은 곳이 하나라도 있어야 합니다.
  return normalize(query) === "" || findMatch(item, query) !== null;
}

/** 정렬 방식. default는 서버가 준 순서(계열의 시대순, 계열 안에서는 등록순)입니다. */
export const SORTS = ["default", "name", "exhibits"] as const;
export type Sort = (typeof SORTS)[number];
/** 화면에 보일 정렬 이름 */
export const SORT_LABEL: Record<Sort, string> = {
  default: "시대순",
  name: "이름순",
  exhibits: "자료 많은 순",
};

/** 한글 가나다순으로 견주는 도구. 한 번 만들어 두고 다시 씁니다(만드는 비용이 큽니다). */
const collator = new Intl.Collator("ko");

/** 고른 방식으로 정렬한 새 배열을 돌려줍니다. 원래 배열은 건드리지 않습니다. */
export function sortItems<T extends SearchItem>(items: T[], sort: Sort): T[] {
  if (sort === "default") return items;
  // toSorted: 원본을 바꾸지 않고 정렬한 사본을 돌려주는 배열 메서드입니다(sort는 원본을 바꿉니다).
  return items.toSorted(
    sort === "name"
      ? (a, b) => collator.compare(a.name, b.name)
      : // 자료가 많은 순. 같으면 이름순으로 두어 결과가 늘 같게 합니다.
        (a, b) => b.exhibitCount - a.exhibitCount || collator.compare(a.name, b.name),
  );
}
