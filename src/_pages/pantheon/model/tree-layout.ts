import type { GenealogyNode } from "@/entities/genealogy";

/**
 * 계보 나무 그림의 배치 계산
 * 중첩된 계보 자료(사람 → 혼인 → 자식)를 "칸과 줄" 좌표가 붙은 평평한 목록으로 바꿉니다.
 * 세대는 왼쪽에서 오른쪽으로 흐릅니다: 사람(0칸) → 배우자(1칸) → 자식(2칸) → 자식의 배우자(3칸) …
 * 길이를 px가 아니라 칸·줄 단위로만 세므로, 실제 크기는 CSS가 정하고 이 파일은 순수 함수로 남습니다.
 */

/** 그림에 놓이는 이름표 하나 */
export type TreeNode = {
  /** 나무 안에서의 자리로 만든 고유한 이름표 (예: "0.1.2"). React의 key로 씁니다. */
  id: string;
  /** person: 맨 위 세대나 자식, partner: 배우자, alone: "배우자 없이"라는 표시 */
  kind: "person" | "partner" | "alone";
  /** 이름표에 쓸 사람. alone이면 null입니다. */
  person: GenealogyNode | null;
  /** 화면 낭독기에 들려줄 관계 (예: "로키·앙그르보다의 자식") */
  relation: string;
  /** 혼인에 붙은 짧은 설명. 배우자 이름표에 함께 보여 줍니다. */
  note?: string;
  /** 가로 자리(칸). 0이 맨 위 세대입니다. */
  column: number;
  /** 세로 자리(줄). 나무 사이를 띄우느라 0.5 단위가 될 수 있습니다. */
  row: number;
};

/** 두 이름표를 잇는 선. union은 혼인(점선), child는 자식(실선)입니다. */
export type TreeEdge = {
  id: string;
  kind: "union" | "child";
  from: { column: number; row: number };
  to: { column: number; row: number };
};

export type TreeLayout = {
  /** 문서 순서(위에서 아래로 읽는 순서)대로의 이름표. 중첩 목록을 읽는 순서와 같습니다. */
  nodes: TreeNode[];
  edges: TreeEdge[];
  /** 그림 전체의 크기(칸 수, 줄 수) */
  columns: number;
  rows: number;
};

/** 맨 위 세대의 나무와 나무 사이에 띄우는 줄 수 */
const ROOT_GAP = 0.5;

/**
 * 계보를 배치합니다.
 * 규칙은 두 가지뿐입니다.
 * 1) 아래에 아무도 없는 이름표(잎)는 다음 빈 줄을 차지합니다.
 * 2) 아래에 누가 있으면, 그 가운데 첫 번째와 같은 줄에 놓입니다.
 * 부모를 자식들 한가운데가 아니라 첫 줄에 두는 이유: 맨 위 세대가 늘 왼쪽 위에 있어, 자식이 수십 명인
 * 계보도 좁은 화면에서 빈 곳이 아니라 이름부터 보입니다. 읽는 순서(위에서 아래)도 중첩 목록과 같아집니다.
 */
export function layoutGenealogy(roots: GenealogyNode[]): TreeLayout {
  const nodes: TreeNode[] = [];
  const edges: TreeEdge[] = [];
  /** 다음에 쓸 빈 줄 */
  let nextRow = 0;
  /** 지금까지 쓴 가장 깊은 칸 */
  let maxColumn = 0;

  /**
   * 이름표 하나를 놓고, 놓인 자리를 돌려줍니다.
   * placeBelow: 이 이름표 아래(오른쪽)의 것들을 놓고 그 줄 번호들을 돌려주는 함수.
   * 이름표를 목록에 "먼저" 넣고 아래를 놓으므로 목록은 문서 순서가 되고, 줄 번호는 아래를 다 놓은 뒤에 정해집니다.
   */
  const place = (
    label: Omit<TreeNode, "column" | "row">,
    column: number,
    placeBelow: (self: TreeNode) => number[],
  ) => {
    const self: TreeNode = { ...label, column, row: 0 };
    nodes.push(self);
    maxColumn = Math.max(maxColumn, column);
    // 구조 분해로 첫 번째 줄 번호만 꺼냅니다. 아래에 아무도 없으면 undefined라 잎으로 봅니다.
    const [first] = placeBelow(self);
    // ??: 왼쪽이 undefined일 때만 오른쪽을 씁니다. (||와 달리 0줄을 "없음"으로 착각하지 않습니다)
    self.row = first ?? nextRow++;
    return self;
  };

  /** 사람 한 명과 그 아래(혼인 → 자식)를 놓습니다. 자식을 놓을 때 자기 자신을 다시 부릅니다(재귀). */
  const placePerson = (
    person: GenealogyNode,
    id: string,
    column: number,
    relation: string,
  ): TreeNode =>
    place({ id, kind: "person", person, relation }, column, (self) =>
      (person.unions ?? []).map((union, unionIndex) => {
        const unionId = `${id}.${unionIndex}`;
        const partner = place(
          {
            id: unionId,
            kind: union.partner ? "partner" : "alone",
            person: union.partner,
            relation: union.partner ? `${person.name}의 배우자` : `${person.name}, 배우자 없이`,
            note: union.note,
          },
          column + 1,
          (partnerSelf) =>
            union.children.map((child, childIndex) => {
              const childId = `${unionId}.${childIndex}`;
              const placed = placePerson(
                child,
                childId,
                column + 2,
                // 부모가 둘이면 "로키·앙그르보다의 자식", 하나면 "로키의 자식"
                `${[person.name, union.partner?.name].filter(Boolean).join("·")}의 자식`,
              );
              // 선은 양 끝의 "객체"를 그대로 들고 있습니다. 부모의 줄 번호는 이 뒤에 정해지지만,
              // 같은 객체를 가리키므로 다 놓고 나면 올바른 값을 읽게 됩니다.
              edges.push({ id: childId, kind: "child", from: partnerSelf, to: placed });
              return placed.row;
            }),
        );
        edges.push({ id: unionId, kind: "union", from: self, to: partner });
        return partner.row;
      }),
    );

  roots.forEach((root, index) => {
    // 두 번째 나무부터는 앞 나무와 조금 띄웁니다.
    if (index > 0) nextRow += ROOT_GAP;
    placePerson(root, String(index), 0, "맨 위 세대");
  });

  return { nodes, edges, columns: maxColumn + 1, rows: nextRow };
}
