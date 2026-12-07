import { describe, expect, it } from "vitest";

import { entryField } from "./fields";
import { entriesSchema, parseMotifInput } from "./schema";
import { TRADITIONS } from "./types";

/** 모든 칸을 채운 폼 값. 전통별 칸은 entryField로 이름을 만듭니다. */
const valid: Record<string, string> = {
  slug: "trickster",
  label: "장난꾸러기",
  archetype: "질서를 흔드는 이가 세계를 바꿉니다.",
  common: "속임수로 얻습니다.\n\n  끝내 벌을 받습니다.  ",
  differences: "그리스는 불을 훔칩니다.",
  order: "6",
  ...Object.fromEntries(
    TRADITIONS.flatMap(({ id, label }) => [
      [entryField(id, "episode"), `${label}의 이야기`],
      [entryField(id, "summary"), "줄거리"],
      [entryField(id, "figures"), "하나, 둘 ,,"],
      [entryField(id, "sources"), "문헌"],
    ]),
  ),
};

describe("parseMotifInput", () => {
  it("폼 값을 모티프로 바꿉니다: 줄은 배열로, 쉼표 목록도 배열로, 전통은 정해진 순서로", () => {
    const result = parseMotifInput(valid);
    if (!result.ok) throw new Error(JSON.stringify(result.fieldErrors));
    expect(result.data).toMatchObject({
      slug: "trickster",
      label: "장난꾸러기",
      common: ["속임수로 얻습니다.", "끝내 벌을 받습니다."],
      differences: ["그리스는 불을 훔칩니다."],
      order: 6,
    });
    expect(result.data.entries.map((entry) => entry.tradition)).toEqual(
      TRADITIONS.map((tradition) => tradition.id),
    );
    expect(result.data.entries[0]).toEqual({
      tradition: "greek",
      episode: "그리스의 이야기",
      summary: "줄거리",
      figures: ["하나", "둘"],
      sources: "문헌",
    });
  });

  it("빈 칸은 그 칸 이름으로 오류를 돌려줍니다(전통별 칸 포함)", () => {
    const result = parseMotifInput({
      ...valid,
      label: " ",
      common: "\n \n",
      order: "0",
      [entryField("norse", "episode")]: "",
      [entryField("hindu", "figures")]: " , ",
    });
    if (result.ok) throw new Error("통과하면 안 됩니다");
    expect(Object.keys(result.fieldErrors).sort()).toEqual(
      ["common", "episode_norse", "figures_hindu", "label", "order"].sort(),
    );
    expect(result.fieldErrors.episode_norse).toEqual(["이야기 이름을 입력해 주세요."]);
  });

  it("주소 이름은 영문 소문자·숫자·하이픈만 받습니다", () => {
    const result = parseMotifInput({ ...valid, slug: "장난" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.fieldErrors)).toEqual(["slug"]);
  });

  it("칸이 아예 없어도(값이 undefined) 오류로 알려 줍니다", () => {
    const result = parseMotifInput({});
    expect(result.ok).toBe(false);
    // 공통 칸 6개 + 전통마다 4칸
    if (!result.ok) expect(Object.keys(result.fieldErrors)).toHaveLength(6 + TRADITIONS.length * 4);
  });
});

describe("entriesSchema (DB에서 읽은 값)", () => {
  it("모르는 전통이 섞여 있으면 통과하지 못합니다", () => {
    const entry = {
      tradition: "greek",
      episode: "가",
      summary: "나",
      figures: ["다"],
      sources: "라",
    };
    expect(entriesSchema.safeParse([entry]).success).toBe(true);
    expect(entriesSchema.safeParse([{ ...entry, tradition: "atlantis" }]).success).toBe(false);
    expect(entriesSchema.safeParse("글자").success).toBe(false);
  });
});
