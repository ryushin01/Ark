import Link from "next/link";

import { monogram, skipsOptimization, type ThumbImage } from "@/shared/lib";
import { SafeImage } from "@/shared/ui/safe-image";

import styles from "./FigureGrid.module.css";

/** 카드 한 장에 필요한 정보. 화면(서버)이 엔티티에서 이만큼만 골라 넘깁니다. */
/**
 * 검색어가 카드의 어디에서 맞았는지.
 * - name·nameEn·epithet: 카드에 보이는 글에서 맞음. range는 그 글의 [시작, 끝) 자리입니다.
 * - extra: 카드에 보이지 않는 글(영역·유물·계열·분류)에서 맞음. 이름표와 글을 한 줄로 덧붙여 보여 줍니다.
 * `|`로 이은 유니온 타입이라, where를 확인하면 TypeScript가 어떤 모양인지 알아봅니다.
 */
export type CardMatch =
  | { where: "name" | "nameEn" | "epithet"; range: [start: number, end: number] }
  | { where: "extra"; label: string; text: string; range: [start: number, end: number] };

/**
 * 글의 range 부분을 <mark>로 감싸 보여 줍니다. range가 없으면 글을 그대로 보여 줍니다.
 * <mark>는 "찾은 곳을 표시함"이라는 뜻의 HTML 요소라, 화면 낭독기 설정에 따라 강조를 알려 주기도 합니다.
 */
function Marked({ text, range }: { text: string; range?: [number, number] }) {
  if (!range) return text;
  // 자리는 NFC로 맞춘 글 기준입니다(matchRange와 같은 기준).
  const source = text.normalize("NFC");
  const [start, end] = range;
  return (
    <>
      {source.slice(0, start)}
      <mark className={styles.mark}>{source.slice(start, end)}</mark>
      {source.slice(end)}
    </>
  );
}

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
  /** 찾기 화면에서만: 검색어가 맞은 곳. 있으면 그 글자를 강조합니다. */
  match?: CardMatch | null;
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
      {figures.map((figure, index) => {
        const { match } = figure;
        /** 이 칸(name 등)에서 맞았으면 그 자리를, 아니면 undefined를 돌려줍니다. */
        const rangeIn = (where: "name" | "nameEn" | "epithet") =>
          match?.where === where ? match.range : undefined;
        return (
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
              <span className={styles.name}>
                <Marked text={figure.name} range={rangeIn("name")} />
              </span>
              <span className={styles.meta}>
                {/* lang="en": 영문 이름을 화면 낭독기가 영어 발음으로 읽게 합니다. */}
                <span lang="en">
                  <Marked text={figure.nameEn} range={rangeIn("nameEn")} />
                </span>{" "}
                · <Marked text={figure.epithet} range={rangeIn("epithet")} />
              </span>
              <span className={styles.count}>
                {figure.kindLabel} · 자료 {figure.exhibitCount}점
              </span>
              {/* 카드에 보이지 않는 글(영역·유물·계열·분류)에서 찾았으면 무엇 때문에 찾아졌는지 한 줄로 알려 줍니다. */}
              {match?.where === "extra" && (
                <span className={styles.found}>
                  {match.label} · <Marked text={match.text} range={match.range} />
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
