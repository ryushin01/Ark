import { describe, expect, it } from "vitest";

import { includesKorean, matchRange, normalize } from "./korean-search";

describe("includesKorean (입력하는 중인 글자)", () => {
  const odin = normalize("오딘");

  it("초성과 음절을 섞어 써도 맞습니다", () => {
    expect(includesKorean(odin, "오ㄷ")).toBe(true);
    expect(includesKorean(odin, "ㅇ딘")).toBe(true);
  });

  it("마지막 글자에 아직 받침을 치지 않았으면 받침만 다른 음절과 맞습니다", () => {
    expect(includesKorean(odin, "오디")).toBe(true);
    expect(includesKorean(odin, "오다")).toBe(false);
    // 마지막이 아닌 글자는 정확히 맞아야 합니다.
    expect(includesKorean(normalize("오딘의창"), "오디의")).toBe(false);
  });

  it("영문과 숫자는 그대로 비교합니다", () => {
    expect(includesKorean("odin", "od")).toBe(true);
    expect(includesKorean("odin", "do")).toBe(false);
  });
});

describe("matchRange (맞은 자리)", () => {
  /** 맞은 부분의 글자를 돌려줍니다. */
  const hit = (text: string, query: string) => {
    const range = matchRange(text, query);
    return range ? text.slice(...range) : null;
  };

  it("원래 글에서 맞은 부분을 돌려줍니다", () => {
    expect(matchRange("천둥의 신", "천둥")).toEqual([0, 2]);
    expect(hit("Thor", "ho")).toBe("ho");
    expect(hit("Thor", "TH")).toBe("Th");
  });

  it("띄어쓰기가 달라도 원래 글의 띄어쓰기까지 포함해 돌려줍니다", () => {
    expect(hit("바바 야가", "바야")).toBe("바 야");
    expect(hit("바바야가", "바바 야가")).toBe("바바야가");
  });

  it("초성과 입력 중인 글자도 맞은 음절 전체를 돌려줍니다", () => {
    expect(hit("제우스", "ㅈㅇ")).toBe("제우");
    expect(hit("오딘", "오디")).toBe("오딘");
  });

  it("맞지 않거나 검색어가 비면 null", () => {
    expect(matchRange("오딘", "토르")).toBeNull();
    expect(matchRange("오딘", "  ")).toBeNull();
  });
});
