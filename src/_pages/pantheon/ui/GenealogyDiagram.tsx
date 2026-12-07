import Link from "next/link";

import { cssVars } from "@/shared/lib";

import { layoutGenealogy, type TreeEdge } from "../model/tree-layout";
import styles from "./GenealogyDiagram.module.css";

import type { GenealogyNode } from "@/entities/genealogy";

/** 자식 쪽으로 꺾이는 자리: 자식 칸의 왼쪽 끝에서 이만큼(칸) 앞입니다. */
const ELBOW = 0.1;

/**
 * 선 하나의 모양(SVG path의 d 값)을 만듭니다. 좌표는 칸·줄 단위이고, 이름표의 한가운데 높이(+0.5줄)를 지납니다.
 * M: 붓을 그 자리로 옮김, H: 가로로 긋기, V: 세로로 긋기. 그래서 "가로 → 세로 → 가로"의 꺾은선이 됩니다.
 * 선은 부모 이름표의 왼쪽 끝에서 시작합니다. 이름표에 종이색 바탕이 있어 글자 뒤의 선은 가려지고,
 * 글자가 끝난 자리부터 선이 보입니다. 글자 길이를 재지 않아도 선이 이름 바로 뒤에서 나오는 것처럼 보입니다.
 */
const pathOf = ({ from, to }: TreeEdge) =>
  `M${from.column} ${from.row + 0.5}H${to.column - ELBOW}V${to.row + 0.5}H${to.column}`;

/** 이름표 안의 사람 이름. Ark에 있는 신·인물이면 그 화면으로 가는 링크입니다. */
function Name({ person }: { person: GenealogyNode }) {
  return (
    <>
      {person.slug ? (
        <Link href={`/figures/${person.slug}`} className={styles.link}>
          {person.name}
        </Link>
      ) : (
        <span className={styles.name}>{person.name}</span>
      )}{" "}
      <span lang="en" className={styles.small}>
        {person.nameEn}
      </span>
    </>
  );
}

/**
 * 계보를 나무 그림으로 보여 줍니다. 세대가 왼쪽에서 오른쪽으로 흐르고, 점선은 혼인, 실선은 자식입니다.
 * - 선만 SVG로 그리고(장식이라 화면 낭독기에는 숨김), 이름표는 보통 HTML 목록입니다.
 *   그래서 링크·초점 표시·글꼴이 사이트의 다른 곳과 똑같이 동작합니다.
 * - 이름표는 중첩 목록과 같은 순서로 놓이고, 화면 낭독기에는 "로키의 배우자"처럼 관계를 함께 들려줍니다.
 * - 자리는 칸·줄 단위의 CSS 변수(--x, --y)로 넘기고 실제 크기는 CSS가 정합니다. 넓은 계보는 옆으로 넘겨 봅니다.
 * 훅도 이벤트도 없어 서버 컴포넌트입니다. 배치 계산은 서버에서 끝나고 브라우저는 결과만 받습니다.
 */
export function GenealogyDiagram({ roots }: { roots: GenealogyNode[] }) {
  const { nodes, edges, columns, rows } = layoutGenealogy(roots);

  return (
    <>
      <p className={styles.lead}>
        세대는 왼쪽에서 오른쪽으로 이어집니다. 점선은 혼인, 실선은 그 사이의 자식입니다. 넓은 계보는
        옆으로 넘겨 봅니다.
      </p>
      <div className={styles.scroll}>
        <div className={styles.canvas} style={cssVars({ "--columns": columns, "--rows": rows })}>
          {/*
            viewBox를 칸·줄 단위로 잡고 preserveAspectRatio="none"으로 캔버스 크기에 꼭 맞게 늘립니다.
            그러면 path의 좌표를 배치 계산의 칸·줄 값 그대로 쓸 수 있습니다.
          */}
          <svg
            className={styles.lines}
            viewBox={`0 0 ${columns} ${rows}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            {edges.map((edge) => (
              <path
                key={edge.id}
                d={pathOf(edge)}
                className={edge.kind === "union" ? styles.union : styles.child}
              />
            ))}
          </svg>
          <ul className={styles.nodes} aria-label="계보 나무">
            {nodes.map((node) => (
              <li
                key={node.id}
                className={styles.node}
                style={cssVars({ "--x": node.column, "--y": node.row })}
              >
                <span className={styles.label}>
                  {/* 그림에서는 선이 알려 주는 관계를, 화면 낭독기에는 말로 들려줍니다. */}
                  <span className="sr-only">{node.relation}: </span>
                  {node.person ? (
                    <Name person={node.person} />
                  ) : (
                    // 배우자 없이 낳은 경우. 관계 설명(…, 배우자 없이)이 이미 읽히므로 보이는 글자는 숨깁니다.
                    <span className={styles.small} aria-hidden="true">
                      배우자 없이
                    </span>
                  )}
                  {/* 사람의 설명과 혼인의 설명 가운데 있는 것을 작은 글자로 덧붙입니다. */}
                  {[node.person?.note, node.note].filter(Boolean).map((note) => (
                    <span key={note} className={styles.small}>
                      {" "}
                      ({note})
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
