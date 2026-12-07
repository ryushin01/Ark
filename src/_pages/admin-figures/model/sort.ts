import sortBy from "lodash-es/sortBy";

/** 정렬에 필요한 두 값만 요구합니다. 그래서 Figure가 아닌 객체에도 쓸 수 있습니다. */
type Sortable = { pantheonSlug: string; order: number };

/**
 * 계열 목록의 순서대로, 같은 계열 안에서는 정해 둔 순서대로 늘어놓습니다. 목록에 없는 계열은 맨 앞에 둡니다.
 * 제네릭 `<T extends Sortable>`: 받은 것과 같은 타입의 배열을 그대로 돌려줍니다(다른 칸을 잃지 않습니다).
 */
export function sortByPantheon<T extends Sortable>(
  figures: T[],
  pantheons: { slug: string }[],
): T[] {
  // "계열의 주소 이름 → 몇 번째인지" 표를 한 번 만들어 둡니다. 신마다 목록을 훑지(findIndex) 않아도 됩니다.
  const position = new Map(pantheons.map((pantheon, index) => [pantheon.slug, index]));
  // sortBy에 기준을 여러 개 주면 앞의 것부터 비교하고, 같으면 다음 기준으로 넘어갑니다.
  return sortBy(figures, [
    // 표에 없는 계열은 -1이 되어 맨 앞에 옵니다.
    (figure) => position.get(figure.pantheonSlug) ?? -1,
    "order",
  ]);
}
