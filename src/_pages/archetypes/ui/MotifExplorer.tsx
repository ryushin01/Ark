"use client";

import { useState } from "react";
import Link from "next/link";

import styles from "./MotifExplorer.module.css";

import type { Motif, MotifId, Tradition } from "../model";

type MotifExplorerProps = { motifs: readonly Motif[]; traditions: readonly Tradition[] };

/**
 * 모티프(창세·홍수·저승)를 고르면 세 전통의 이야기를 나란히 보여 줍니다.
 * 모든 모티프의 내용은 처음부터 문서에 있고, 고르지 않은 것만 숨겨 두므로 자바스크립트 없이도 첫 모티프를 읽을 수 있습니다.
 */
export function MotifExplorer({ motifs, traditions }: MotifExplorerProps) {
  const [active, setActive] = useState<MotifId | undefined>(motifs[0]?.id);

  return (
    <div className="px-global">
      <div role="group" aria-label="모티프 고르기" className={styles.tabs}>
        {motifs.map((motif) => (
          <button
            key={motif.id}
            type="button"
            className={styles.tab}
            aria-pressed={motif.id === active}
            aria-controls={`motif-${motif.id}`}
            onClick={() => setActive(motif.id)}
          >
            {motif.label}
          </button>
        ))}
      </div>

      {motifs.map((motif) => (
        <section
          key={motif.id}
          id={`motif-${motif.id}`}
          className={styles.panel}
          aria-labelledby={`motif-${motif.id}-title`}
          hidden={motif.id !== active}
        >
          <h2 id={`motif-${motif.id}-title`} className={styles.panelTitle}>
            {motif.label}
          </h2>
          <p className={styles.archetype}>{motif.archetype}</p>

          <ul className={styles.cards} aria-label={`${motif.label} 모티프를 전하는 세 전통`}>
            {motif.entries.map((entry) => {
              const tradition = traditions.find((item) => item.id === entry.tradition);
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
                  {tradition ? (
                    <Link href={`/pantheons/${tradition.pantheonSlug}`} className={styles.link}>
                      {tradition.label} 신화 계열 보기 <span aria-hidden="true">→</span>
                    </Link>
                  ) : null}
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
