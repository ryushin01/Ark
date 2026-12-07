import { describe, expect, it } from "vitest";

import {
  type Filterable,
  isFiltering,
  matchesFilter,
  NO_FILTER,
  parseFilter,
  toSearch,
} from "./filter";

const PANTHEONS = ["norse", "greek", "other"];

const mjolnir: Filterable = {
  kind: "weapon",
  pantheon: "norse",
  keywords: ["묠니르", "Mjölnir", "무기", "북유럽 신화", "토르"],
};

describe("parseFilter", () => {
  it("주소의 값을 읽습니다", () => {
    expect(parseFilter("?q=검&kind=weapon&pantheon=norse", PANTHEONS)).toEqual({
      query: "검",
      kind: "weapon",
      pantheon: "norse",
    });
  });

  it("값이 없거나 모르는 값이면 거르지 않습니다", () => {
    expect(parseFilter("", PANTHEONS)).toEqual(NO_FILTER);
    expect(parseFilter("?kind=toString&pantheon=atlantis", PANTHEONS)).toEqual(NO_FILTER);
  });
});

describe("toSearch", () => {
  it("기본값은 빼고 만듭니다", () => {
    expect(toSearch(NO_FILTER)).toBe("");
    expect(toSearch({ ...NO_FILTER, kind: "treasure" })).toBe("?kind=treasure");
  });

  it("읽은 것을 다시 쓰면 같은 상태가 됩니다", () => {
    const filter = { query: "황금 사과", kind: "treasure", pantheon: "greek" } as const;
    expect(parseFilter(toSearch(filter), PANTHEONS)).toEqual(filter);
  });

  it("거르기와 상관없는 값은 그대로 둡니다", () => {
    expect(toSearch({ ...NO_FILTER, query: "검" }, "?utm=a&q=창&kind=weapon")).toBe(
      "?utm=a&q=%EA%B2%80",
    );
  });
});

describe("isFiltering", () => {
  it("아무것도 고르지 않았거나 공백만 쳤으면 거르지 않는 것입니다", () => {
    expect(isFiltering(NO_FILTER)).toBe(false);
    expect(isFiltering({ ...NO_FILTER, query: "  " })).toBe(false);
  });

  it("하나라도 고르면 거르는 것입니다", () => {
    expect(isFiltering({ ...NO_FILTER, query: "검" })).toBe(true);
    expect(isFiltering({ ...NO_FILTER, kind: "armor" })).toBe(true);
    expect(isFiltering({ ...NO_FILTER, pantheon: "norse" })).toBe(true);
  });
});

describe("matchesFilter", () => {
  it("거르지 않으면 모두 맞습니다", () => {
    expect(matchesFilter(mjolnir, NO_FILTER)).toBe(true);
  });

  it("이름(한글·영문·초성), 지닌 이, 계열 이름으로 찾습니다", () => {
    expect(matchesFilter(mjolnir, { ...NO_FILTER, query: "묠니" })).toBe(true);
    expect(matchesFilter(mjolnir, { ...NO_FILTER, query: "mjö" })).toBe(true);
    expect(matchesFilter(mjolnir, { ...NO_FILTER, query: "ㅁㄴㄹ" })).toBe(true);
    expect(matchesFilter(mjolnir, { ...NO_FILTER, query: "토르" })).toBe(true);
    expect(matchesFilter(mjolnir, { ...NO_FILTER, query: "북유럽" })).toBe(true);
    expect(matchesFilter(mjolnir, { ...NO_FILTER, query: "성배" })).toBe(false);
  });

  it("갈래와 계열은 둘 다 맞아야 합니다", () => {
    expect(matchesFilter(mjolnir, { ...NO_FILTER, kind: "weapon", pantheon: "norse" })).toBe(true);
    expect(matchesFilter(mjolnir, { ...NO_FILTER, kind: "weapon", pantheon: "greek" })).toBe(false);
    expect(matchesFilter(mjolnir, { ...NO_FILTER, kind: "armor" })).toBe(false);
  });
});
