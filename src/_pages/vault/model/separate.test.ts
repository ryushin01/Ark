import { describe, expect, it } from "vitest";

import { CANVAS_COLUMNS } from "./canvas";
import { separateSameImage } from "./separate";

const tile = (slug: string, src: string | null = `/${slug}.jpg`) => ({
  slug,
  image: src === null ? null : { src },
});
const fill = (count: number) => Array.from({ length: count }, (_, i) => tile(`t${i}`));

describe("separateSameImage", () => {
  it("번호가 이어진 같은 그림을 한 화면에 보이지 않을 만큼 떼어 놓습니다", () => {
    const tiles = fill(165);
    tiles[101] = tile("kaumodaki", "/same.jpg");
    tiles[102] = tile("panchajanya", "/same.jpg");
    const result = separateSameImage(tiles);
    const [a, b] = ["kaumodaki", "panchajanya"].map((slug) =>
      result.findIndex((item) => item.slug === slug),
    );
    const columnGap = Math.abs((a % CANVAS_COLUMNS) - (b % CANVAS_COLUMNS));
    const rowGap = Math.abs(Math.floor(a / CANVAS_COLUMNS) - Math.floor(b / CANVAS_COLUMNS));
    expect(Math.min(columnGap, CANVAS_COLUMNS - columnGap) > 4 || rowGap > 3).toBe(true);
    // 둘이 자리를 맞바꿨을 뿐이라 나머지 차례는 그대로입니다.
    expect(result.filter((item, i) => item !== tiles[i])).toHaveLength(2);
    expect(new Set(result)).toEqual(new Set(tiles));
  });

  it("그림이 없는 타일끼리는 옮기지 않고, 겹치는 것이 없으면 그대로입니다", () => {
    const tiles = [...fill(20), tile("x", null), tile("y", null)];
    expect(separateSameImage(tiles)).toEqual(tiles);
  });

  it("떼어 놓을 자리가 없으면 그대로 둡니다", () => {
    const tiles = [tile("a", "/same.jpg"), tile("b", "/same.jpg")];
    expect(separateSameImage(tiles)).toEqual(tiles);
  });

  it("한 화면에 세 번 나오는 그림도 서로 떼어 놓습니다", () => {
    const tiles = fill(165);
    for (const i of [49, 50, 51]) tiles[i] = tile(`same${i}`, "/same.jpg");
    const spots = separateSameImage(tiles).flatMap((item, i) =>
      item.image?.src === "/same.jpg" ? [i] : [],
    );
    for (let i = 1; i < spots.length; i++) expect(spots[i] - spots[i - 1]).toBeGreaterThan(3);
  });
});
