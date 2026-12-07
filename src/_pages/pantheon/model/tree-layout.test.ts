import { describe, expect, it } from "vitest";

import { layoutGenealogy } from "./tree-layout";

import type { GenealogyNode } from "@/entities/genealogy";

const loki: GenealogyNode = {
  name: "로키",
  nameEn: "Loki",
  unions: [
    {
      partner: { name: "앙그르보다", nameEn: "Angrboða" },
      children: [
        { name: "펜리르", nameEn: "Fenrir" },
        { name: "요르문간드", nameEn: "Jörmungandr" },
        { name: "헬", nameEn: "Hel" },
      ],
    },
    {
      partner: null,
      children: [{ name: "슬레이프니르", nameEn: "Sleipnir" }],
      note: "암말로 변해",
    },
  ],
};

/** 이름(또는 "배우자 없이")으로 이름표를 찾습니다. */
const find = (roots: GenealogyNode[], name: string | null) => {
  const node = layoutGenealogy(roots).nodes.find((item) => (item.person?.name ?? null) === name);
  if (!node) throw new Error(`${name} 이름표가 없습니다`);
  return node;
};

describe("layoutGenealogy", () => {
  it("세대는 오른쪽으로: 사람 0칸, 배우자 1칸, 자식 2칸", () => {
    expect(find([loki], "로키").column).toBe(0);
    expect(find([loki], "앙그르보다").column).toBe(1);
    expect(find([loki], "헬").column).toBe(2);
    expect(layoutGenealogy([loki]).columns).toBe(3);
  });

  it("잎은 한 줄씩 차지하고, 부모는 첫 자식과 같은 줄에 놓입니다", () => {
    expect(
      ["펜리르", "요르문간드", "헬", "슬레이프니르"].map((name) => find([loki], name).row),
    ).toEqual([0, 1, 2, 3]);
    // 첫 자식(펜리르)과 같은 줄
    expect(find([loki], "앙그르보다").row).toBe(0);
    // 배우자 없는 혼인은 그 자식과 같은 줄
    expect(find([loki], null).row).toBe(3);
    // 첫 혼인과 같은 줄
    expect(find([loki], "로키").row).toBe(0);
    expect(layoutGenealogy([loki]).rows).toBe(4);
  });

  it("이름표는 중첩 목록과 같은 순서로 나옵니다", () => {
    expect(layoutGenealogy([loki]).nodes.map((node) => node.person?.name ?? "배우자 없이")).toEqual(
      ["로키", "앙그르보다", "펜리르", "요르문간드", "헬", "배우자 없이", "슬레이프니르"],
    );
  });

  it("화면 낭독기에 들려줄 관계와 혼인의 설명을 붙입니다", () => {
    expect(find([loki], "로키").relation).toBe("맨 위 세대");
    expect(find([loki], "앙그르보다").relation).toBe("로키의 배우자");
    expect(find([loki], "헬").relation).toBe("로키·앙그르보다의 자식");
    expect(find([loki], null)).toMatchObject({ kind: "alone", note: "암말로 변해" });
    expect(find([loki], "슬레이프니르").relation).toBe("로키의 자식");
  });

  it("혼인은 점선(union), 자식은 실선(child)으로 잇고 양 끝 자리가 이름표와 같습니다", () => {
    const { edges } = layoutGenealogy([loki]);
    expect(edges.filter((edge) => edge.kind === "union")).toHaveLength(2);
    expect(edges.filter((edge) => edge.kind === "child")).toHaveLength(4);
    // "0.0.2": 첫 사람(0)의 첫 혼인(0)의 세 번째 자식(2) = 헬
    const toHel = edges.find((edge) => edge.id === "0.0.2");
    expect(toHel).toMatchObject({ from: { column: 1, row: 0 }, to: { column: 2, row: 2 } });
  });

  it("맨 위 세대가 여럿이면 나무 사이를 띄웁니다", () => {
    const solo: GenealogyNode = { name: "이미르", nameEn: "Ymir" };
    const layout = layoutGenealogy([solo, loki]);
    expect(find([solo, loki], "이미르").row).toBe(0);
    expect(find([solo, loki], "펜리르").row).toBe(1.5);
    expect(layout.rows).toBe(5.5);
  });

  it("빈 계보는 빈 그림입니다", () => {
    expect(layoutGenealogy([])).toEqual({ nodes: [], edges: [], columns: 1, rows: 0 });
  });
});
