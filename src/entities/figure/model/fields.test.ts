import { describe, expect, it } from "vitest";

import { MOCK_FIGURES } from "../api/mock-data";
import { DEITY_FIELDS, fieldsOf } from "./fields";

const gods = MOCK_FIGURES.filter((figure) => figure.kind === "god");
const labels = (slug: string) => {
  const figure = MOCK_FIGURES.find((item) => item.slug === slug);
  return figure ? fieldsOf(figure).map((field) => field.label) : [];
};

/** 맡은 일이 아니라 성품이나 이야기를 뜻하거나, 뜻이 둘인 낱말(말 = 탈것·이야기)이라 분야로 나누지 않습니다. */
const NOT_FIELDS = [
  "화신(아바타라)",
  "고행",
  "순결",
  "분노",
  "불교",
  "인내",
  "모험",
  "해방",
  "제사",
  "희생 제의",
  "말",
];

describe("신의 분야", () => {
  it("모든 신이 적어도 한 분야에 든다", () => {
    expect(gods.filter((god) => fieldsOf(god).length === 0).map((god) => god.name)).toEqual([]);
  });

  it("신의 영역 낱말은 빠짐없이 어느 분야에 속한다", () => {
    const words = new Set<string>([...NOT_FIELDS, ...DEITY_FIELDS.flatMap((field) => field.words)]);
    const missing = gods.flatMap((god) => god.domains.filter((domain) => !words.has(domain)));
    expect([...new Set(missing)]).toEqual([]);
  });

  it("맡은 일이 여럿인 신은 여러 분야에 든다", () => {
    expect(labels("apollo")).toEqual(["사냥과 활", "음악과 시, 춤", "치유와 불사", "운명과 예언"]);
    expect(labels("poseidon")).toEqual(["바다와 강", "땅과 산, 숲"]);
  });

  it("영웅과 몬스터는 분야를 나누지 않는다", () => {
    expect(labels("heracles")).toEqual([]);
  });

  it("분야마다 신이 다섯 이상이다", () => {
    for (const field of DEITY_FIELDS) {
      const count = gods.filter((god) => fieldsOf(god).includes(field)).length;
      expect(count, field.label).toBeGreaterThanOrEqual(5);
    }
  });
});
