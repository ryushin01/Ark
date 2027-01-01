// 고른 모티프(상태)가 있어 클라이언트 컴포넌트입니다.
"use client";

import { useState } from "react";
import Link from "next/link";

import styles from "./MotifExplorer.module.css";

import type { Motif, Tradition } from "@/entities/motif";

type MotifExplorerProps = { motifs: readonly Motif[]; traditions: readonly Tradition[] };

/**
 * 모티프(창세·인류의 기원·신들의 다툼·홍수·저승)를 고르면 여러 전통의 이야기를 나란히 보여 줍니다.
 * 모든 모티프의 내용은 처음부터 문서(HTML)에 있고, 고르지 않은 것만 hidden으로 숨겨 둡니다.
 * 그래서 자바스크립트 없이도 첫 모티프를 읽을 수 있고, 검색 엔진도 모든 모티프를 읽습니다.
 */
export function MotifExplorer({ motifs, traditions }: MotifExplorerProps) {
  // 지금 고른 모티프. 처음에는 첫 번째입니다(목록이 비어 있으면 undefined).
  const [active, setActive] = useState<string | undefined>(motifs[0]?.slug);
  // "전통 id → 전통" 표. 카드마다 목록을 훑지 않고 바로 찾습니다.
  const traditionById = new Map(traditions.map((tradition) => [tradition.id, tradition]));

  return (
    <div className="px-global">
      {/* 하나를 고르는 버튼 묶음. 고른 버튼은 aria-pressed로 알립니다. */}
      <div role="group" aria-label="모티프 고르기" className={styles.tabs}>
        {motifs.map((motif) => (
          <button
            key={motif.slug}
            type="button"
            className={styles.tab}
            aria-pressed={motif.slug === active}
            // 이 버튼이 어느 구역을 여닫는지 id로 잇습니다.
            aria-controls={`motif-${motif.slug}`}
            onClick={() => setActive(motif.slug)}
          >
            {motif.label}
          </button>
        ))}
      </div>

      {motifs.map((motif) => (
        <section
          key={motif.slug}
          id={`motif-${motif.slug}`}
          className={styles.panel}
          aria-labelledby={`motif-${motif.slug}-title`}
          // hidden: 화면에서도, 화면 낭독기에서도 숨깁니다. 고른 모티프만 보입니다.
          hidden={motif.slug !== active}
        >
          <h2 id={`motif-${motif.slug}-title`} className={styles.panelTitle}>
            {motif.label}
          </h2>
          <p className={styles.archetype}>{motif.archetype}</p>

          <ul className={styles.cards} aria-label={`${motif.label} 모티프를 전하는 전통들`}>
            {motif.entries.map((entry) => {
              const tradition = traditionById.get(entry.tradition);
              return (
                <li key={entry.tradition} className={styles.card}>
                  <p className={styles.tradition}>{tradition?.label}</p>
                  <h3 className={styles.episode}>{entry.episode}</h3>
                  <p className={styles.summary}>{entry.summary}</p>
                  <p className={styles.figures}>
                    <span className={styles.label}>나오는 이</span> {entry.figures.join(" · ")}
                  </p>
                  <p className={styles.sources}>
                    <span className={styles.label}>전하는 글</span> {entry.sources}
                  </p>
                  {tradition && (
                    <Link href={`/pantheons/${tradition.pantheonSlug}`} className={styles.link}>
                      {/* 화살표는 장식이라 화면 낭독기에는 숨깁니다. */}
                      {tradition.label} 신화 계열 보기 <span aria-hidden="true">→</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>

          <div className={styles.compare}>
            <div>
              <h3 className={styles.compareTitle}>닮은 점</h3>
              <ul className={styles.compareList}>
                {motif.common.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className={styles.compareTitle}>다른 점</h3>
              <ul className={styles.compareList}>
                {motif.differences.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
