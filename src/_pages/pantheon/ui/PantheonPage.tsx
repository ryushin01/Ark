import Link from "next/link";
import { notFound } from "next/navigation";
import groupBy from "lodash-es/groupBy";

import { getExhibits, unlistedCredit } from "@/entities/exhibit/index.server";
import { kindLabel } from "@/entities/figure";
import { getFiguresByPantheon } from "@/entities/figure/index.server";
import { getGenealogy } from "@/entities/genealogy/index.server";
import { getPantheon, getPantheons } from "@/entities/pantheon/index.server";
import { toShown, toThumb } from "@/shared/lib";
import { CreditLine, Divider, RevealImage, RevealText } from "@/shared/ui";
import { type FigureCard, FigureGrid } from "@/widgets/figure-grid";
import { SiteFooter } from "@/widgets/site-footer";

import { GenealogyTree } from "./GenealogyTree";
import styles from "./PantheonPage.module.css";

/** 빌드할 때 미리 만들어 둘 주소 목록입니다. 계열마다 { slug }를 돌려줍니다. */
export async function generatePantheonParams() {
  const pantheons = await getPantheons();
  return pantheons.map((pantheon) => ({ slug: pantheon.slug }));
}

/** 이 화면의 <head> 정보입니다. 제목·설명과, 계열의 대표 자료 이미지를 공유 이미지로 씁니다. */
export async function generatePantheonMetadata(slug: string) {
  const [pantheon, exhibits] = await Promise.all([getPantheon(slug), getExhibits()]);
  if (!pantheon) return {};
  const image = exhibits.find((exhibit) => exhibit.id === pantheon.coverExhibitId)?.image;
  return {
    title: pantheon.name,
    description: pantheon.summary,
    alternates: { canonical: `/pantheons/${slug}` },
    openGraph: {
      title: pantheon.name,
      description: pantheon.summary,
      // 그림이 있을 때만 images 키를 넣습니다.
      ...(image && {
        images: [{ url: image.src, width: image.width, height: image.height, alt: image.alt }],
      }),
    },
  };
}

/** 신화 계열 상세: 소개, 대표 자료, 속한 신·인물, 계보, 다음 계열 */
export async function PantheonPage({ slug }: { slug: string }) {
  // 필요한 다섯 가지를 동시에 읽습니다(워터폴 방지).
  const [pantheon, pantheons, figures, exhibits, genealogy] = await Promise.all([
    getPantheon(slug),
    getPantheons(),
    getFiguresByPantheon(slug),
    getExhibits(),
    getGenealogy(slug),
  ]);
  if (!pantheon) notFound();

  const cover = exhibits.find((exhibit) => exhibit.id === pantheon.coverExhibitId);
  // 출처는 README의 출처 전체 목록에 모읍니다. 목록에 없는 자료(어드민에서 더하거나 고친 자료)만 화면에 함께 보여 줍니다.
  const coverCredit = cover ? unlistedCredit(cover) : null;
  // 다음 계열: 연대순 목록에서 바로 뒤. 마지막이면 나머지 연산(%)으로 처음으로 돌아갑니다.
  const index = pantheons.findIndex((item) => item.slug === slug);
  const next = pantheons[(index + 1) % pantheons.length];

  // 자료를 "신의 주소 이름"별로 한 번만 묶어 둡니다.
  // 신마다 전체 자료를 처음부터 훑으면(filter) 신 수 × 자료 수만큼 비교하지만, 묶어 두면 한 번 훑고 끝납니다.
  const exhibitsByFigure = groupBy(exhibits, "figureSlug");

  // 카드에 필요한 값만 골라 넘깁니다.
  const cards: FigureCard[] = figures.map((figure) => {
    const own = exhibitsByFigure[figure.slug] ?? [];
    // 구조 분해로 첫 자료를 꺼냅니다. 없으면 undefined입니다.
    const [first] = own;
    return {
      slug: figure.slug,
      name: figure.name,
      nameEn: figure.nameEn,
      epithet: figure.epithet,
      kindLabel: kindLabel(figure),
      image: first ? toThumb(first.image) : null,
      exhibitCount: own.length,
    };
  });

  return (
    <>
      <header className={`${styles.header} px-global`}>
        <div className="grid-default">
          <div className={styles.titleCol}>
            <p className={styles.eyebrow}>
              <span lang="en">{pantheon.nameEn} Mythology</span> · {pantheon.region}
            </p>
            <RevealText as="h1" mode="words" text={pantheon.name} className={styles.title} />
          </div>
          <p className={styles.era}>
            {/* 화살표는 장식이라 화면 낭독기에는 숨깁니다. */}
            <span aria-hidden="true">→ </span>
            {pantheon.eraLabel}
          </p>
        </div>
      </header>

      {cover && (
        <div className={`${styles.cover} px-global`}>
          {/* 첫 화면의 가장 큰 그림(LCP)이라 eager로 먼저 받습니다. */}
          <RevealImage image={toShown(cover.image)} fit="cover" sizes="100vw" eager />
        </div>
      )}
      {coverCredit && (
        <p className={`${styles.coverCredit} px-global`}>
          <CreditLine credit={coverCredit} />
        </p>
      )}

      <section className="px-global" aria-labelledby="about-title">
        <Divider />
        <h2 id="about-title" className={styles.srOnly}>
          {pantheon.name} 소개
        </h2>
        <div className={`grid-default ${styles.about}`}>
          <RevealText text={pantheon.summary} className={styles.summary} />
          <div className={styles.description}>
            {pantheon.description.map((paragraph) => (
              <RevealText key={paragraph} text={paragraph} />
            ))}
            <p className={styles.source}>가장 이른 주요 문헌: {pantheon.earliestSource}</p>
          </div>
        </div>
      </section>

      <section className={`${styles.figures} px-global`} aria-labelledby="figures-title">
        <Divider />
        <RevealText
          as="h2"
          id="figures-title"
          mode="words"
          text="신과 영웅"
          className={styles.sectionTitle}
        />
        <FigureGrid figures={cards} />
      </section>

      {/* 계보가 있는 계열만 그립니다. */}
      {genealogy && <GenealogyTree genealogy={genealogy} />}

      {/* 계열이 하나뿐이면 "다음"이 자기 자신이 되므로 그리지 않습니다. */}
      {next && next.slug !== slug && (
        <nav className={`${styles.next} px-global`} aria-label="다음 계열">
          <Divider />
          <Link href={`/pantheons/${next.slug}`} className={styles.nextLink}>
            <span className={styles.nextLabel}>다음 계열 · {next.eraLabel}</span>
            <span className={styles.nextName}>{next.name}</span>
          </Link>
        </nav>
      )}

      <SiteFooter />
    </>
  );
}
