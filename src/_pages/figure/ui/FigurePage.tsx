import Link from "next/link";
// notFound: 부르면 404 화면으로 넘어갑니다(예외를 던져 함수가 거기서 끝납니다).
import { notFound } from "next/navigation";
import sortBy from "lodash-es/sortBy";

// 엔티티마다 두 문으로 가져옵니다. 타입·순수 함수는 `@/entities/x`, 서버에서만 쓰는 읽기 함수는 `…/index.server`.
import { getExhibits, unlistedCredit } from "@/entities/exhibit/index.server";
import { fieldsOf, findBonds, kindLabel } from "@/entities/figure";
import { figureSource, getFigure, getFigures } from "@/entities/figure/index.server";
import { findRelatives } from "@/entities/genealogy";
import { getGenealogies } from "@/entities/genealogy/index.server";
import { getPantheons } from "@/entities/pantheon/index.server";
import { relicsOf } from "@/entities/relic";
import { getRelics } from "@/entities/relic/index.server";
import { WORK_MEDIUM_LABEL } from "@/entities/work";
import { getWorksByFigure } from "@/entities/work/index.server";
import { features } from "@/shared/config";
import { Divider, RevealText } from "@/shared/ui";
import { SiteFooter } from "@/widgets/site-footer";

import { figureStructuredData, jsonLdText } from "../model/structured-data";
import { BondSection } from "./BondSection";
import { ExhibitGallery } from "./ExhibitGallery";
import { FamilySection } from "./FamilySection";
import styles from "./FigurePage.module.css";
import { RelicSection } from "./RelicSection";

import type { Exhibit } from "@/entities/exhibit";
import type { ImageCredit } from "@/shared/lib";

/**
 * 출처 전체 목록(README)에 없는 자료(어드민에서 더하거나 고친 자료)의 출처를 "자료 id → 출처"로 모읍니다.
 * 이런 자료만 화면에 출처를 보여 줍니다.
 */
function unlistedCredits(exhibits: Exhibit[]) {
  const credits: Record<string, ImageCredit> = {};
  for (const exhibit of exhibits) {
    const credit = unlistedCredit(exhibit);
    // 목록에 있는 자료는 null이 오므로 건너뜁니다.
    if (credit) credits[exhibit.id] = credit;
  }
  return credits;
}

/**
 * 빌드할 때 미리 만들어 둘 주소 목록입니다. 신마다 { slug }를 돌려주면 Next.js가 /figures/{slug}를 미리 그려 둡니다.
 * (라우트 파일의 generateStaticParams가 이 함수를 그대로 내보냅니다.)
 */
export async function generateFigureParams() {
  const figures = await getFigures();
  return figures.map((figure) => ({ slug: figure.slug }));
}

/** 이 화면의 <head> 정보입니다. 제목·설명과, 대표 자료 이미지를 공유 이미지(링크 미리보기)로 씁니다. */
export async function generateFigureMetadata(slug: string) {
  // 두 가지를 동시에 읽습니다.
  const [figure, exhibits] = await Promise.all([getFigure(slug), getExhibits()]);
  // 없는 신이면 빈 객체를 돌려줘 기본 메타데이터를 쓰게 합니다(화면 쪽에서 404가 됩니다).
  if (!figure) return {};
  const image = exhibits.find((exhibit) => exhibit.figureSlug === slug)?.image;
  return {
    title: figure.name,
    description: figure.summary,
    // canonical: "이 화면의 대표 주소". 같은 화면이 여러 주소로 열려도 검색 엔진이 하나로 모읍니다.
    alternates: { canonical: `/figures/${slug}` },
    openGraph: {
      title: `${figure.name} — ${figure.epithet}`,
      description: figure.summary,
      // 그림이 있을 때만 images 키를 넣습니다. (거짓을 펼치면 아무것도 더해지지 않습니다)
      ...(image && {
        images: [{ url: image.src, width: image.width, height: image.height, alt: image.alt }],
      }),
    },
  };
}

/** 신·인물 상세: 소개, 가족, 탈것·동반자, 유물, 소장 자료, (아카이브가 켜져 있으면) 영향을 받은 작품, 같은 계열의 다른 신 */
export async function FigurePage({ slug }: { slug: string }) {
  // 이 화면에 필요한 것을 한꺼번에 읽습니다. 서로 기다릴 필요가 없는 읽기는 Promise.all로 동시에 시작해야
  // "하나 끝나고 다음"으로 이어지는 워터폴이 생기지 않습니다. (전에는 신을 먼저 읽고 나서 나머지를 읽었습니다)
  const [figure, figures, exhibits, pantheons, works, genealogies, relics] = await Promise.all([
    getFigure(slug),
    getFigures(),
    getExhibits(),
    getPantheons(),
    // 아카이브 기능이 꺼져 있으면 읽지 않고 빈 목록으로 둡니다.
    features.archive ? getWorksByFigure(slug) : [],
    getGenealogies(),
    getRelics(),
  ]);
  if (!figure) notFound();

  // 이 신이 맡은 분야(신이 아니면 비어 있습니다)
  const fields = fieldsOf(figure);
  // 이 이야기가 전하는 글(따로 적어 둔 인물만)
  const written = figureSource(slug);
  // 이 신이 속한 계열. 계열 목록(캐시됨)에서 찾습니다.
  const pantheon = pantheons.find((item) => item.slug === figure.pantheonSlug);
  // 이 신의 자료만
  const own = exhibits.filter((exhibit) => exhibit.figureSlug === slug);
  // 같은 계열의 다른 신(자기 자신 제외), 정해 둔 순서대로
  const siblings = sortBy(
    figures.filter((item) => item.pantheonSlug === figure.pantheonSlug && item.slug !== slug),
    "order",
  );

  return (
    <>
      {/* 검색 엔진용 구조화 데이터(이동 경로·소개). 실행되는 스크립트가 아니라 데이터라 화면과 CSP에 영향이 없습니다. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdText(figureStructuredData(figure, pantheon, own[0]?.image)),
        }}
      />
      <header className={`${styles.header} px-global`}>
        {pantheon && (
          // 이동 경로(breadcrumb). nav에 이름을 붙여 머리글의 주 메뉴와 구분합니다.
          <nav aria-label="현재 위치" className={styles.breadcrumb}>
            <ol>
              <li>
                <Link href="/">홈</Link>
              </li>
              <li>
                <Link href={`/pantheons/${pantheon.slug}`}>{pantheon.name}</Link>
              </li>
              {/* 지금 보고 있는 화면은 링크가 아니라 글자로 두고 aria-current로 알립니다. */}
              <li aria-current="page">{figure.name}</li>
            </ol>
          </nav>
        )}
        <div className="grid-default">
          <div className={styles.titleCol}>
            <p className={styles.eyebrow}>
              <span lang="en">{figure.nameEn}</span> · {kindLabel(figure)}
            </p>
            <RevealText as="h1" mode="words" text={figure.name} className={styles.title} />
            <p className={styles.epithet}>{figure.epithet}</p>
          </div>
          <div className={styles.domains}>
            <h2 className={styles.domainsTitle}>관장하는 영역</h2>
            <ul>
              {figure.domains.map((domain) => (
                <li key={domain}>{domain}</li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      {/* aria-labelledby: 이 구역의 이름은 저 id의 제목이라고 알려 줍니다. */}
      <section className="px-global" aria-labelledby="about-title">
        <Divider />
        {/* 눈에는 보이지 않지만 화면 낭독기의 제목 목록에는 나오는 제목입니다. */}
        <h2 id="about-title" className={styles.srOnly}>
          {figure.name} 소개
        </h2>
        <div className={`grid-default ${styles.about}`}>
          <RevealText text={figure.summary} className={styles.summary} />
          <div className={styles.description}>
            {figure.description.map((paragraph) => (
              <RevealText key={paragraph} text={paragraph} />
            ))}
          </div>
          {fields.length > 0 && (
            <p className={styles.fields}>
              같은 일을 맡은 신:{" "}
              {fields.map((field) => (
                <Link key={field.id} href={`/deities#${field.id}`} className={styles.fieldLink}>
                  {field.label}
                </Link>
              ))}
            </p>
          )}
          {written && (
            <p className={styles.fields}>
              전하는 글: {written.source}
              <a href={written.reference} className={styles.fieldLink}>
                더 찾아보기(위키백과, 영어)
              </a>
            </p>
          )}
        </div>
      </section>

      {/* 아래 세 절은 보여 줄 것이 없으면 스스로 아무것도 그리지 않습니다. */}
      <FamilySection
        relatives={findRelatives(genealogies, slug)}
        pantheonSlug={figure.pantheonSlug}
      />

      <BondSection rows={findBonds(slug)} figures={figures} />

      <RelicSection relics={relicsOf(relics, slug)} />

      <section className={`${styles.section} px-global`} aria-labelledby="exhibits-title">
        <Divider />
        <h2 id="exhibits-title" className={styles.sectionTitle}>
          소장 자료 <span className={styles.count}>{own.length}점</span>
        </h2>
        <ExhibitGallery exhibits={own} credits={unlistedCredits(own)} />
      </section>

      {works.length > 0 && (
        <section className={`${styles.section} px-global`} aria-labelledby="works-title">
          <Divider />
          <h2 id="works-title" className={styles.sectionTitle}>
            이 신화가 남긴 흔적
          </h2>
          <ul className={styles.works}>
            {works.map((work) => (
              <li key={work.slug}>
                {/* 아카이브 화면의 그 작품 자리(#slug)로 바로 갑니다. */}
                <Link href={`/archive#${work.slug}`} className={styles.workLink}>
                  <span className={styles.workTitle}>{work.title}</span>
                  <span className={styles.workMeta}>
                    {WORK_MEDIUM_LABEL[work.medium]}
                    {work.year && ` · ${work.year}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {siblings.length > 0 && pantheon && (
        <nav className={`${styles.section} px-global`} aria-labelledby="siblings-title">
          <Divider />
          <h2 id="siblings-title" className={styles.siblingsTitle}>
            {pantheon.name}의 다른 신
          </h2>
          <ul className={styles.siblings}>
            {siblings.map((item) => (
              <li key={item.slug}>
                <Link href={`/figures/${item.slug}`} className={styles.siblingLink}>
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <SiteFooter />
    </>
  );
}
