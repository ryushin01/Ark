// 마우스를 따라다니는 미리보기(상태·이벤트)가 있어 클라이언트 컴포넌트입니다.
"use client";

// PointerEvent는 타입만 필요하므로 `type`을 붙여 가져옵니다.
import { type PointerEvent, useRef, useState } from "react";
import Link from "next/link";

import { cssVars, skipsOptimization, smallSrc, type ThumbImage } from "@/shared/lib";
import { RevealText } from "@/shared/ui";
import { SafeImage } from "@/shared/ui/safe-image";

import styles from "./FigureIndex.module.css";

/** 계열 하나와 그에 속한 신·인물들. 서버(HomePage)가 필요한 값만 골라 넘깁니다. */
export type FigureIndexGroup = {
  pantheonSlug: string;
  pantheonName: string;
  figures: {
    slug: string;
    name: string;
    nameEn: string;
    epithet: string;
    image: ThumbImage | null;
  }[];
};

/**
 * 모든 신·인물의 색인입니다.
 * 큰 글자 목록으로 보여 주고, 넓은 화면에서 마우스를 올리면 대표 자료 이미지가 커서를 따라다닙니다.
 * 미리보기는 장식이라 보조기기에는 숨깁니다.
 */
export function FigureIndex({ groups }: { groups: FigureIndexGroup[] }) {
  // 미리보기 상자(DOM 요소)를 가리키는 상자
  const previewRef = useRef<HTMLDivElement>(null);
  // 지금 보여 줄 그림. 올려 둔 줄이 없으면 null
  const [preview, setPreview] = useState<ThumbImage | null>(null);

  /**
   * 마우스가 움직일 때마다 미리보기를 커서 자리로 옮깁니다.
   * 위치를 state에 넣지 않고 DOM 스타일을 직접 바꿉니다. pointermove는 초당 수십 번 일어나는데,
   * state로 하면 그때마다 목록 전체(수백 줄)를 다시 그리게 됩니다.
   */
  const movePreview = (event: PointerEvent) => {
    const element = previewRef.current;
    if (!element) return;
    // translate는 레이아웃을 다시 계산하지 않고 합성 단계에서만 움직여 가볍습니다.
    element.style.translate = `${event.clientX}px ${event.clientY}px`;
  };

  return (
    <section
      id="figures"
      className={`${styles.section} px-global`}
      aria-labelledby="figures-title"
      // 줄마다 걸지 않고 구역 하나에만 겁니다(이벤트는 자식에서 부모로 올라옵니다).
      onPointerMove={movePreview}
    >
      <RevealText
        as="h2"
        id="figures-title"
        mode="words"
        text="신과 영웅"
        className={styles.title}
      />

      <div className={styles.groups}>
        {groups.map((group) => (
          <section
            key={group.pantheonSlug}
            aria-labelledby={`index-${group.pantheonSlug}`}
            // --rows: 이 계열의 줄 수. CSS가 여러 단으로 나눌 때 씁니다.
            style={cssVars({ "--rows": group.figures.length })}
          >
            <h3 id={`index-${group.pantheonSlug}`} className={styles.groupTitle}>
              <Link href={`/pantheons/${group.pantheonSlug}`}>{group.pantheonName}</Link>
            </h3>
            <ul className={styles.list}>
              {group.figures.map((figure) => (
                <li key={figure.slug}>
                  <Link
                    href={`/figures/${figure.slug}`}
                    className={styles.row}
                    // 줄에 들어오면 그 신의 그림을, 나가면 비웁니다.
                    onPointerEnter={() => setPreview(figure.image)}
                    onPointerLeave={() => setPreview(null)}
                  >
                    <span className={styles.name}>{figure.name}</span>
                    <span className={styles.nameEn} lang="en">
                      {figure.nameEn}
                    </span>
                    <span className={styles.epithet}>{figure.epithet}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* 커서를 따라다니는 상자. 장식이라 화면 낭독기에는 숨깁니다. */}
      <div ref={previewRef} className={styles.preview} aria-hidden="true">
        {preview && (
          <div
            // key를 그림 주소로 주면, 다른 그림으로 바뀔 때 React가 이 요소를 새로 만들어 등장 애니메이션이 다시 돕니다.
            key={preview.src}
            className={styles.previewFrame}
            style={{ aspectRatio: `${preview.width} / ${preview.height}` }}
          >
            <SafeImage
              // 240px로 작게 보이므로 미리 줄여 둔 작은 그림을 받습니다.
              src={smallSrc(preview.src)}
              unoptimized={skipsOptimization(preview.src)}
              alt=""
              fill
              sizes="240px"
              className={styles.previewImage}
            />
          </div>
        )}
      </div>
    </section>
  );
}
