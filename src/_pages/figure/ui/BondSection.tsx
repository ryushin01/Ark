import Link from "next/link";

import { Divider } from "@/shared/ui";

// 가족 절과 모양이 같아 그 스타일을 함께 씁니다.
import styles from "./FamilySection.module.css";

import type { BondRow, Figure } from "@/entities/figure";

/** 신화 속 탈것·동반자 절입니다. 짝이 없으면 그리지 않습니다. */
export function BondSection({ rows, figures }: { rows: BondRow[]; figures: Figure[] }) {
  if (rows.length === 0) return null;
  // "주소 이름 → 한글 이름" 표를 한 번 만들어 둡니다.
  // 짝마다 전체 목록을 처음부터 훑는 find 대신, Map은 열쇠로 바로 찾습니다.
  const names = new Map(figures.map((figure) => [figure.slug, figure.name]));

  return (
    <section className={`${styles.section} px-global`} aria-labelledby="bonds-title">
      <Divider />
      <h2 id="bonds-title" className={styles.title}>
        탈것·동반자
      </h2>
      {/* <dl>: "이름(dt) - 내용(dd)" 짝의 목록. 화면 낭독기가 짝을 이어서 읽어 줍니다. */}
      <dl className={styles.list}>
        {rows.map(({ label, items }) => (
          <div key={label} className={styles.row}>
            <dt>{label}</dt>
            <dd>
              <ul className={styles.people}>
                {items.map(({ slug, note }) => (
                  <li key={slug}>
                    <Link href={`/figures/${slug}`} className={styles.link}>
                      {/* 이름을 못 찾으면(데이터가 어긋났을 때) 주소 이름이라도 보여 줍니다. */}
                      {names.get(slug) ?? slug}
                    </Link>
                    {note && <span className={styles.note}> ({note} 전함)</span>}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
