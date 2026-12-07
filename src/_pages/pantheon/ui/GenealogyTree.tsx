import Link from "next/link";

import { Divider } from "@/shared/ui";

import { GenealogyDiagram } from "./GenealogyDiagram";
import styles from "./GenealogyTree.module.css";
import { GenealogyViews } from "./GenealogyViews";

import type { Genealogy, GenealogyNode } from "@/entities/genealogy";

/** 사람 이름입니다. Ark에 있는 신·인물이면 그 화면으로 가는 링크, 아니면 글자입니다. */
function Person({ node }: { node: GenealogyNode }) {
  return (
    <span className={styles.person}>
      {node.slug ? (
        <Link href={`/figures/${node.slug}`} className={styles.link}>
          {node.name}
        </Link>
      ) : (
        <span className={styles.name}>{node.name}</span>
      )}{" "}
      <span lang="en" className={styles.en}>
        {node.nameEn}
      </span>
      {node.note && <span className={styles.note}> ({node.note})</span>}
    </span>
  );
}

/**
 * 한 사람과 그 아래(혼인 → 자식)를 그립니다.
 * 자식을 그릴 때 자기 자신(PersonItem)을 다시 씁니다. 데이터가 나무 구조라 컴포넌트도 재귀로 만듭니다.
 */
function PersonItem({ node }: { node: GenealogyNode }) {
  return (
    <li className={styles.item}>
      <Person node={node} />
      {node.unions && node.unions.length > 0 && (
        <ul className={styles.unions}>
          {node.unions.map((union, index) => (
            // 배우자 이름을 key로 쓰고, 배우자가 없는 혼인은 순서로 구분합니다.
            <li key={union.partner?.name ?? `alone-${index}`} className={styles.union}>
              <p className={styles.couple}>
                {/* ‘─’ 기호는 눈으로 보는 표시라 화면 낭독기에는 숨기고, */}
                <span aria-hidden="true" className={styles.mark}>
                  ─{" "}
                </span>
                {union.partner ? (
                  <>
                    {/* 대신 "배우자"라는 말을 화면 낭독기에만 들려줍니다. */}
                    <span className="sr-only">배우자 </span>
                    <Person node={union.partner} />
                  </>
                ) : (
                  <span className={styles.alone}>배우자 없이</span>
                )}
                {union.note && <span className={styles.note}> ({union.note})</span>}
              </p>
              {union.children.length > 0 && (
                <ul className={styles.children} aria-label="자식">
                  {union.children.map((child) => (
                    <PersonItem key={child.name} node={child} />
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * 신들의 계보 절입니다. 같은 계보를 두 가지로 보여 줍니다.
 * - 목록(기본): ‘─’ 뒤는 배우자, 들여 쓴 목록은 그 사이의 자식입니다. 중첩 목록(<ul> 안의 <ul>)이라
 *   화면 낭독기로도 위아래 관계를 따라갈 수 있고, 자바스크립트가 없어도 보입니다.
 * - 나무: 세대가 왼쪽에서 오른쪽으로 흐르는 그림입니다(GenealogyDiagram). 한눈에 갈래를 보기 좋습니다.
 *
 * 이 컴포넌트는 서버에서 두 보기를 모두 만들어, 전환만 맡는 작은 클라이언트 컴포넌트(GenealogyViews)에
 * "이미 만든 화면"으로 넘깁니다. 그래서 계보 자료와 그리는 코드는 브라우저로 내려가지 않습니다.
 */
export function GenealogyTree({ genealogy }: { genealogy: Genealogy }) {
  return (
    <section className={`${styles.section} px-global`} aria-labelledby="genealogy-title">
      <Divider />
      {/* 신 화면의 "계보 전체 보기" 링크가 이 id로 내려옵니다. */}
      <h2 id="genealogy-title" className={styles.title}>
        신들의 계보
      </h2>
      <p className={styles.source}>따른 문헌: {genealogy.source}</p>
      <GenealogyViews
        list={
          <>
            <p className={styles.lead}>
              ‘─’ 뒤는 배우자, 들여 쓴 줄은 그 사이의 자식입니다. 이름에 밑줄이 있으면 Ark에 기록된
              신·인물입니다.
            </p>
            <ul className={styles.tree}>
              {genealogy.roots.map((root, index) => (
                // 맨 위 세대에 같은 이름이 있을 수 있어 순서를 함께 넣습니다.
                <PersonItem key={`${root.name}-${index}`} node={root} />
              ))}
            </ul>
          </>
        }
        diagram={<GenealogyDiagram roots={genealogy.roots} />}
      />
    </section>
  );
}
