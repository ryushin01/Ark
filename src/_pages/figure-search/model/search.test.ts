import { describe, expect, it } from "vitest";

import { findMatch, matches, type SearchItem, sortItems } from "./search";

const thor: SearchItem = {
  slug: "thor",
  name: "토르",
  nameEn: "Thor",
  epithet: "천둥의 신",
  domains: ["천둥", "농경"],
  pantheonName: "북유럽 신화",
  continent: "europe",
  kind: "god",
  kindLabel: "신",
  image: null,
  exhibitCount: 1,
  relics: ["묠니르", "Mjölnir", "메긴교르드", "Megingjörð"],
  fields: ["천둥과 비바람"],
};

describe("matches", () => {
  it("검색어가 비어 있으면 모두 맞습니다", () => {
    expect(matches(thor, "  ")).toBe(true);
  });

  it("영문 이름은 대소문자를 가리지 않습니다", () => {
    expect(matches(thor, "THOR")).toBe(true);
  });

  it("관장 영역과 계열 이름으로도 찾습니다", () => {
    expect(matches(thor, "농경")).toBe(true);
    expect(matches(thor, "북유럽")).toBe(true);
  });

  it("띄어쓰기가 달라도 찾습니다", () => {
    expect(matches(thor, "천 둥의신")).toBe(true);
  });

  it("분류 이름으로도 찾습니다", () => {
    expect(matches(thor, "영웅")).toBe(false);
    expect(matches({ ...thor, kind: "hero", kindLabel: "영웅" }, "영웅")).toBe(true);
  });

  it("맞지 않으면 false", () => {
    expect(matches(thor, "바다")).toBe(false);
  });

  it("지닌 유물 이름(한글·영문)으로 찾습니다", () => {
    expect(matches(thor, "묠니르")).toBe(true);
    expect(matches(thor, "mjölnir")).toBe(true);
    expect(matches(thor, "궁니르")).toBe(false);
  });

  it("초성으로 찾습니다", () => {
    expect(matches(thor, "ㅌㄹ")).toBe(true);
    expect(matches(thor, "ㅊㄷ")).toBe(true);
    expect(matches(thor, "ㅁㄴㄹ")).toBe(true);
    expect(matches(thor, "ㅂㄷ")).toBe(false);
  });
});

describe("분야로 찾기", () => {
  it("영역에 없는 말도 분야 이름으로 찾고, 까닭을 알려 줍니다", () => {
    expect(findMatch(thor, "비바람")).toEqual({
      where: "extra",
      label: "분야",
      text: "천둥과 비바람",
      range: [4, 7],
    });
  });
});

describe("findMatch (왜 찾아졌는지)", () => {
  it("카드에 보이는 글에서 맞으면 그 자리를 돌려줍니다", () => {
    expect(findMatch(thor, "토")).toEqual({ where: "name", range: [0, 1] });
    expect(findMatch(thor, "hor")).toEqual({ where: "nameEn", range: [1, 4] });
    expect(findMatch(thor, "천둥")).toEqual({ where: "epithet", range: [0, 2] });
  });

  it("보이지 않는 글에서 맞으면 이름표와 글을 함께 돌려줍니다", () => {
    expect(findMatch(thor, "농경")).toEqual({
      where: "extra",
      label: "영역",
      text: "농경",
      range: [0, 2],
    });
    expect(findMatch(thor, "묠니")).toMatchObject({
      where: "extra",
      label: "유물",
      text: "묠니르",
    });
    expect(findMatch(thor, "북유럽")).toMatchObject({ where: "extra", label: "계열" });
  });

  it("맞은 곳이 없으면 null", () => {
    expect(findMatch(thor, "제우스")).toBeNull();
    expect(findMatch(thor, "")).toBeNull();
  });
});

describe("sortItems", () => {
  const zeus: SearchItem = { ...thor, slug: "zeus", name: "제우스", exhibitCount: 3 };
  const odin: SearchItem = { ...thor, slug: "odin", name: "오딘", exhibitCount: 3 };
  const items = [thor, zeus, odin];
  const names = (list: SearchItem[]) => list.map((item) => item.name);

  it("기본은 받은 순서 그대로입니다", () => {
    expect(sortItems(items, "default")).toBe(items);
  });

  it("이름순은 가나다순입니다", () => {
    expect(names(sortItems(items, "name"))).toEqual(["오딘", "제우스", "토르"]);
  });

  it("자료 많은 순은 같으면 이름순이고, 원래 배열을 바꾸지 않습니다", () => {
    expect(names(sortItems(items, "exhibits"))).toEqual(["오딘", "제우스", "토르"]);
    expect(names(items)).toEqual(["토르", "제우스", "오딘"]);
  });
});
