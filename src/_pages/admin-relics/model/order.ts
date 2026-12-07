import sortBy from "lodash-es/sortBy";

/**
 * 고른 것들을 "원래 순서에 있던 것은 그 순서대로, 없던 것은 뒤에 고른 순서대로" 늘어놓습니다.
 * 예) 원래 [토르, 로키], 고른 것 [오딘, 로키, 토르] → [토르, 로키, 오딘]
 * 유물은 첫 번째 인물이 "대표 주인"이라 순서가 뜻을 가집니다. 체크박스는 화면에 놓인 순서대로 값이 오기 때문에,
 * 고칠 때 대표 주인이 바뀌어 버리지 않도록 원래 순서를 되살립니다.
 */
export function orderLike(selected: string[], original: string[]): string[] {
  /** 정렬 기준이 되는 순위. 원래 목록에 있으면 그 자리, 없으면 맨 뒤(목록 길이)입니다. */
  const rank = (slug: string) => {
    const index = original.indexOf(slug);
    return index < 0 ? original.length : index;
  };
  // sortBy는 순위가 같은 것끼리의 원래 순서를 지킵니다(안정 정렬). 그래서 새로 고른 것들은 고른 순서대로 남습니다.
  return sortBy(selected, rank);
}
