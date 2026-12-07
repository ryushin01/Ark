import Link from "next/link";

import { monogram, skipsOptimization, type ThumbImage } from "@/shared/lib";
import { SafeImage } from "@/shared/ui/safe-image";

import styles from "./FigureGrid.module.css";

/** 카드 한 장에 필요한 정보. 화면(서버)이 엔티티에서 이만큼만 골라 넘깁니다. */
export type FigureCard = {
  slug: string;
  name: string;
  nameEn: string;
  epithet: string;
  /** 분류 이름 (예: 신, 영웅, 몬스터 · 신수) */
  kindLabel: string;
  /** 대표 자료 그림. 없으면 null이고 이름 첫 글자를 대신 보여 줍니다. */
  image: ThumbImage | null;
  exhibitCount: number;
};

/**
 * 신·인물 카드 목록입니다. 카드 전체가 신 페이지로 가는 링크입니다.
 * eagerCount: 첫 화면에 보이는 카드 수(목록이 화면 맨 위 가까이 있을 때). 이 카드들의 이미지는 지연 로딩하지 않고,
 * 첫 카드는 가장 큰 요소(LCP)라 먼저 받습니다.
 */
export function FigureGrid({
  figures,
  eagerCount = 0,
}: {
  figures: FigureCard[];
  eagerCount?: number;
}) {
  return (
    <ul className={styles.grid}>
      {figures.map((figure, index) => (
        <li key={figure.slug}>
          {/* 링크 안에는 <div> 대신 <span>을 씁니다. <a> 안에는 문장 수준의 요소만 넣는 것이 안전합니다. */}
          <Link href={`/figures/${figure.slug}`} className={styles.card}>
            <span className={styles.media}>
              {figure.image ? (
                <SafeImage
                  src={figure.image.src}
                  unoptimized={skipsOptimization(figure.image.src)}
                  // 그림 옆에 이름이 글자로 있으므로 그림은 장식입니다. alt를 비워 이름을 두 번 읽지 않게 합니다.
                  alt=""
                  fill
                  // 넓은 화면은 세 칸, 좁은 화면은 한 칸으로 놓입니다.
                  sizes="(min-width: 768px) 33vw, 100vw"
                  loading={index < eagerCount ? "eager" : "lazy"}
                  fetchPriority={index === 0 && eagerCount > 0 ? "high" : "auto"}
                  className={styles.image}
                />
              ) : (
                // 퍼블릭 도메인 그림을 찾지 못한 신의 기본 그림: 오선 위에 영문 이름 첫 글자를 새깁니다
                // (비밀 전시실의 빈 진열장과 같은 방식). "자료 0점"과 같은 내용이라 화면 낭독기에는 숨깁니다.
                // (링크 이름이 신 이름으로 시작하게)
                <span className={styles.empty} aria-hidden="true">
                  <span className={styles.glyph} lang="en">
                    {monogram(figure.nameEn)}
                  </span>
                  <span className={styles.emptyNote}>자료 준비 중</span>
                </span>
              )}
            </span>
            <span className={styles.name}>{figure.name}</span>
            <span className={styles.meta}>
              {/* lang="en": 영문 이름을 화면 낭독기가 영어 발음으로 읽게 합니다. */}
              <span lang="en">{figure.nameEn}</span> · {figure.epithet}
            </span>
            <span className={styles.count}>
              {figure.kindLabel} · 자료 {figure.exhibitCount}점
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
