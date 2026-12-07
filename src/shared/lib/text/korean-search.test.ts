import { describe, expect, it } from "vitest";

import { includesKorean, normalize } from "./korean-search";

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
