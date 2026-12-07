// 한글 초성·입력 중 글자까지 맞춰 주는 공용 찾기 도우미입니다(비밀 전시실의 찾기도 같은 것을 씁니다).
import { includesKorean, normalize } from "@/shared/lib";

import type { FigureKind } from "@/entities/figure";
import type { Continent } from "@/entities/pantheon";
import type { FigureCard } from "@/widgets/figure-grid";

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
};

/** 이름(한글·영문), 별칭, 분류, 관장 영역, 계열 이름, 유물 이름 가운데 하나라도 검색어와 맞으면 맞습니다. */
export function matches(item: SearchItem, query: string) {
  const needle = normalize(query);
  // 검색어가 비었으면 모두 맞습니다.
  if (!needle) return true;
  return [
    item.name,
    item.nameEn,
    item.epithet,
    item.kindLabel,
    item.pantheonName,
    ...item.domains,
    ...item.relics,
    // some: 하나라도 맞으면 거기서 멈추고 true
  ].some((field) => includesKorean(normalize(field), needle));
}
