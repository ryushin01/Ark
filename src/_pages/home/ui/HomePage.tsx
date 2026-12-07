// lodash에서 필요한 함수만 하나씩 가져옵니다.
import groupBy from "lodash-es/groupBy";
import keyBy from "lodash-es/keyBy";
import sortBy from "lodash-es/sortBy";

import { getExhibits, unlistedCredit } from "@/entities/exhibit/index.server";
import { getFigures } from "@/entities/figure/index.server";
import { getPantheons } from "@/entities/pantheon/index.server";
import { toThumb } from "@/shared/lib";
import { RevealText } from "@/shared/ui";
import { SiteFooter } from "@/widgets/site-footer";

import { FigureIndex, type FigureIndexGroup } from "./FigureIndex";
import styles from "./HomePage.module.css";
import { type ScoreRow, ScoreRows } from "./ScoreRows";
import { type ScoreMovement, ScoreStage } from "./ScoreStage";

import type { ArchiveImage } from "@/shared/lib";
import type { Metadata } from "next";

/** 홈은 제목·설명을 루트 레이아웃의 기본값으로 쓰고 canonical(대표 주소)만 정합니다. */
export const homeMetadata: Metadata = { alternates: { canonical: "/" } };

/** 계열 하나에서 브라우저로 넘길 그림 수. 첫 화면 무대의 콜라주 자리 수(ScoreStage의 SLOTS)이자 목록의 필름 장수입니다. */
const IMAGES_PER_PANTHEON = 5;

/** 저작자 표기 의무가 없는 자료인지. 작은 필름과 콜라주에는 이런 자료만 씁니다(화면에 출처를 적을 자리가 없어서). */
const isAttributionFree = (image: ArchiveImage) =>
  /^(public domain|cc0|no restrictions)/i.test(image.credit.license);

/**
 * 홈 화면(서버 컴포넌트)입니다.
 * 서버에서 데이터를 읽어 화면에 필요한 모양으로 다듬은 뒤, 움직임이 있는 세 조각(무대·목록·색인)에 넘깁니다.
 * 그 조각들은 클라이언트 컴포넌트라, 넘기는 값이 그대로 HTML과 함께 전송됩니다. 그래서 "쓰는 값만" 골라 넘깁니다.
 */
export async function HomePage() {
  // 세 가지를 동시에 읽습니다(워터폴 방지).
  const [pantheons, figures, exhibits] = await Promise.all([
    getPantheons(),
    getFigures(),
    getExhibits(),
  ]);

  // ── 찾기용 표를 한 번씩만 만들어 둡니다 ──
  // 신 수백 명 × 자료 수백 점을 그때그때 find·filter로 훑으면 비교 횟수가 곱으로 늘어납니다.
  // 미리 묶어 두면 그 뒤로는 열쇠로 바로 꺼냅니다.

  /** 계열마다 그 계열의 신·인물(정해 둔 순서대로) */
  const figuresByPantheon = groupBy(sortBy(figures, "order"), "pantheonSlug");
  const figuresOf = (pantheonSlug: string) => figuresByPantheon[pantheonSlug] ?? [];
  /** 자료 id → 자료 */
  const exhibitById = keyBy(exhibits, "id");
  /** 신의 주소 이름 → 그 신의 자료들 */
  const exhibitsByFigure = groupBy(exhibits, "figureSlug");
  /** 신의 주소 이름 → 속한 계열의 주소 이름 */
  const pantheonOfFigure = new Map(figures.map((figure) => [figure.slug, figure.pantheonSlug]));
  /** 계열의 주소 이름 → 그 계열 신들의 자료들. groupBy는 원래 순서를 지키므로 자료 목록의 순서가 그대로 남습니다. */
  const exhibitsByPantheon = groupBy(
    exhibits,
    (exhibit) => pantheonOfFigure.get(exhibit.figureSlug) ?? "",
  );

  /** 신의 대표 그림(첫 자료). 자료가 없으면 null */
  const thumbOf = (figureSlug: string) => {
    const [first] = exhibitsByFigure[figureSlug] ?? [];
    return first ? toThumb(first.image) : null;
  };

  // 계열마다 한 번만 계산해 무대와 목록이 함께 씁니다.
  const pantheonViews = pantheons.map((pantheon) => {
    const members = figuresOf(pantheon.slug);
    // 대표 자료. 지정한 id의 자료가 지워졌으면 undefined입니다.
    const cover = exhibitById[pantheon.coverExhibitId];
    // 그 계열의 자료 가운데 대표가 아니고 출처 표기 의무가 없는 것(자료 목록의 원래 순서 그대로)
    const others = (exhibitsByPantheon[pantheon.slug] ?? [])
      .filter((exhibit) => exhibit.id !== cover?.id)
      .map((exhibit) => exhibit.image)
      .filter(isAttributionFree);
    // 대표 자료를 앞에 두고 나머지를 이은 뒤, 쓰는 만큼만 잘라 썸네일 정보로 줄입니다.
    const images = [...(cover ? [cover.image] : []), ...others]
      .slice(0, IMAGES_PER_PANTHEON)
      .map(toThumb);
    // 출처는 README의 출처 전체 목록에 모읍니다. 목록에 없는 대표 자료만 무대에 출처를 함께 넘깁니다.
    const coverCredit = cover ? unlistedCredit(cover) : null;
    return { pantheon, members, images, coverCredit };
  });

  /** 첫 화면 무대(악보)에 넘길 값 */
  const movements: ScoreMovement[] = pantheonViews.map(({ pantheon, images, coverCredit }) => ({
    slug: pantheon.slug,
    name: pantheon.name,
    nameEn: pantheon.nameEn,
    eraLabel: pantheon.eraLabel,
    images,
    // 출처가 있을 때만 키를 넣습니다(없는 키는 전송되지 않습니다).
    ...(coverCredit ? { coverCredit } : {}),
  }));

  /** 신화 계열 목록에 넘길 값 */
  const rows: ScoreRow[] = pantheonViews.map(({ pantheon, members, images }) => ({
    slug: pantheon.slug,
    name: pantheon.name,
    nameEn: pantheon.nameEn,
    eraLabel: pantheon.eraLabel,
    continent: pantheon.continent,
    earliestSource: pantheon.earliestSource,
    figureCount: members.length,
    images,
  }));

  /** 신·인물 색인에 넘길 값 */
  const indexGroups: FigureIndexGroup[] = pantheonViews.map(({ pantheon, members }) => ({
    pantheonSlug: pantheon.slug,
    pantheonName: pantheon.name,
    figures: members.map((figure) => ({
      slug: figure.slug,
      name: figure.name,
      nameEn: figure.nameEn,
      epithet: figure.epithet,
      image: thumbOf(figure.slug),
    })),
  }));

  return (
    <>
      <ScoreStage movements={movements} />

      <section className={`${styles.intro} px-global`} aria-labelledby="intro-title">
        {/* 눈에는 보이지 않는 제목. 화면 낭독기의 제목 목록에서 이 구역을 찾을 수 있게 합니다. */}
        <h2 id="intro-title" className="sr-only">
          소개
        </h2>
        <RevealText
          className={styles.statement}
          // 낱말 하나(Ark)에만 다른 글꼴을 주려고 글자 대신 JSX를 넘깁니다.
          text={
            <>
              <span className={styles.brand} lang="en">
                Ark
              </span>
              는 세계 여러 문명의 신화를 한곳에 모은 도서관입니다. 신과 영웅이 어떤 모습으로
              새겨지고 그려져 왔는지, 조각상과 회화, 유물로 따라갑니다.
            </>
          }
        />
        <RevealText
          className={styles.introNote}
          text="모든 자료는 박물관과 기록 보관소가 공개한 퍼블릭 도메인·CC 라이선스 이미지입니다. 저작자와 라이선스는 맨 아래 '자료 출처'에 모았습니다."
        />
      </section>

      <ScoreRows items={rows} />
      <FigureIndex groups={indexGroups} />
      <SiteFooter />
    </>
  );
}
