import sortBy from "lodash-es/sortBy";

import type { Relic } from "../model/types";

/** 신·인물이 지니거나 관련된 유물을 전시 순서대로 돌려줍니다. */
export function relicsOf(relics: Relic[], figureSlug: string): Relic[] {
  return sortBy(
    relics.filter((relic) => relic.figureSlugs.includes(figureSlug)),
    "order",
  );
}

/**
 * 앞뒤 유물(전시 동선)을 찾습니다. 처음과 끝은 이어집니다(마지막의 다음은 첫 번째).
 * 유물이 목록에 없거나 하나뿐이면 null입니다.
 */
export function neighborsOf(relics: Relic[], slug: string): { prev: Relic; next: Relic } | null {
  const sorted = sortBy(relics, "order");
  const index = sorted.findIndex((relic) => relic.slug === slug);
  if (index < 0 || sorted.length < 2) return null;
  // Array.at은 음수를 "뒤에서부터"로 읽습니다. at(-1)은 마지막 항목이라 첫 유물의 "이전"이 저절로 마지막이 됩니다.
  const prev = sorted.at(index - 1);
  // 나머지 연산(%)으로 끝을 넘어가면 처음으로 돌아옵니다. 예) 길이 5에서 (4 + 1) % 5 = 0
  const next = sorted[(index + 1) % sorted.length];
  // 위 조건들 때문에 실제로는 항상 값이 있지만, 타입이 그것을 알도록 한 번 확인합니다.
  return prev && next ? { prev, next } : null;
}
