import { CANVAS_COLUMNS } from "./canvas";

/** 한 화면에 함께 보일 수 있는 거리(열·줄). 이보다 가까우면 같은 그림이 나란히 보입니다. */
const NEAR_COLUMNS = 4;
const NEAR_ROWS = 3;

/** 끝과 처음이 이어진 길이 size에서의 거리 */
const wrapped = (a: number, b: number, size: number) => {
  const gap = Math.abs(a - b) % size;
  return Math.min(gap, size - gap);
};

/**
 * 같은 그림을 쓰는 타일이 한 화면에 붙어 보이지 않게 자리를 바꿉니다.
 * 한 소장품에 두 유물이 함께 그려진 경우(비슈누의 철퇴와 소라고둥) 번호가 이어져 나란히 놓이기 때문입니다.
 * 나머지 타일의 차례는 그대로 두고, 같은 입력에는 늘 같은 결과를 냅니다.
 */
export function separateSameImage<T extends { image: { src: string } | null }>(
  tiles: readonly T[],
  columns = CANVAS_COLUMNS,
): T[] {
  const result = [...tiles];
  const rows = Math.max(1, Math.ceil(result.length / columns));
  const near = (a: number, b: number) =>
    // 움직임을 끄면 한 줄 목록으로 보이므로, 차례가 이어진 것도 가까운 것으로 봅니다.
    Math.abs(a - b) <= NEAR_ROWS ||
    (wrapped(a % columns, b % columns, columns) <= NEAR_COLUMNS &&
      wrapped(Math.floor(a / columns), Math.floor(b / columns), rows) <= NEAR_ROWS);
  /** tile을 at 자리에 두면 가까이에 같은 그림이 있는지(skip 자리는 비었다고 봄) */
  const clashes = (tile: T, at: number, skip: number) =>
    tile.image !== null &&
    result.some(
      (other, index) =>
        index !== at && index !== skip && other.image?.src === tile.image?.src && near(index, at),
    );

  for (let index = 0; index < result.length; index++) {
    const tile = result[index];
    if (!tile || !clashes(tile, index, index)) continue;
    // 가까운 자리부터 차례로, 서로 바꿔도 둘 다 괜찮은 자리를 찾습니다. 없으면(타일이 적으면) 그대로 둡니다.
    const target = result
      .map((_, at) => at)
      .sort((a, b) => Math.abs(a - index) - Math.abs(b - index) || a - b)
      .find((at) => {
        const other = result[at];
        // 같은 그림끼리 맞바꾸면 붙은 채 그대로라 뺍니다.
        return (
          other &&
          other.image?.src !== tile.image?.src &&
          !clashes(tile, at, index) &&
          !clashes(other, index, at)
        );
      });
    const other = target === undefined ? undefined : result[target];
    if (target === undefined || !other) continue;
    result[index] = other;
    result[target] = tile;
  }
  return result;
}
