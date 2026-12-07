import Link from "next/link";
import { notFound } from "next/navigation";

import { getExhibits } from "@/entities/exhibit/index.server";
import { getFigures } from "@/entities/figure/index.server";
import { getPantheons } from "@/entities/pantheon/index.server";
import { neighborsOf, RELIC_KIND_LABEL } from "@/entities/relic";
import { getRelic, getRelics } from "@/entities/relic/index.server";
import { monogram, skipsOptimization } from "@/shared/lib";
import { SafeImage } from "@/shared/ui/safe-image";
import { SiteFooter } from "@/widgets/site-footer";

import { relicNo } from "../model/relic-no";
import { LorePlayer } from "./LorePlayer";
import styles from "./RelicPage.module.css";
import { VaultMasthead, VaultMenu } from "./VaultChrome";

// 전시실 전용 어두운 바탕과 글꼴
import "./vault-theme.css";

/** 빌드할 때 미리 만들어 둘 주소 목록입니다. 유물마다 { slug }를 돌려줍니다. */
export async function generateRelicParams() {
  const relics = await getRelics();
  return relics.map((relic) => ({ slug: relic.slug }));
}

/** 이 화면의 <head> 정보입니다. 제목·설명과 유물 그림을 공유 이미지로 씁니다. */
export async function generateRelicMetadata(slug: string) {
  const [relic, exhibits] = await Promise.all([getRelic(slug), getExhibits()]);
  if (!relic) return {};
  const image = exhibits.find((exhibit) => exhibit.id === relic.exhibitId)?.image;
  return {
    title: `${relic.name} — 비밀 전시실`,
    description: relic.power,
    alternates: { canonical: `/vault/${slug}` },
    openGraph: {
      title: `${relic.name} (${relic.nameEn})`,
      description: relic.power,
      // 그림이 있을 때만 images 키를 넣습니다.
      ...(image && {
        images: [{ url: image.src, width: image.width, height: image.height, alt: image.alt }],
      }),
    },
  };
}

/** 이름 길이에 따라 큰 이름의 크기를 고릅니다. 짧은 이름(5자 이하)은 아주 크게, 길수록 작게 해 한 줄에 들어가게 합니다. */
const nameSize = (name: string) => (name.length <= 5 ? "xl" : name.length <= 9 ? "lg" : "md");

/** 힘 설명이 이 글자 수를 넘으면 글자 크기를 한 단계 줄입니다. */
const LONG_GIST = 70;

/**
 * 유물 상세: 같은 그림을 크게 흐리게 깐 배경 위에 번호와 큰 이름, 가운데 정사각형 진열 패널,
 * 오른쪽에 '이야기 듣기'(브라우저 음성 합성)와 힘(요지)·기원·대가·지닌 이를 둡니다.
 */
export async function RelicPage({ slug }: { slug: string }) {
  // 다섯 가지를 동시에 읽습니다(워터폴 방지).
  const [relic, relics, figures, exhibits, pantheons] = await Promise.all([
    getRelic(slug),
    getRelics(),
    getFigures(),
    getExhibits(),
    getPantheons(),
  ]);
  if (!relic) notFound();

  // 유물의 그림(지정한 자료가 없으면 null)
  const image = exhibits.find((item) => item.id === relic.exhibitId)?.image ?? null;
  // "주소 이름 → 신" 표를 만들어 지닌 이들을 찾습니다.
  const figureBySlug = new Map(figures.map((figure) => [figure.slug, figure]));
  const owners = relic.figureSlugs
    .map((figureSlug) => figureBySlug.get(figureSlug))
    // 찾지 못한 것(undefined)을 걸러 냅니다. TypeScript 5.5부터는 이 모양의 filter가 타입도 좁혀 줍니다.
    .filter((figure) => figure !== undefined);
  // 대표 주인(첫 번째)의 계열
  const pantheon = pantheons.find((item) => item.slug === owners[0]?.pantheonSlug);
  // 앞뒤 유물(전시 동선)
  const neighbors = neighborsOf(relics, slug);
  // 읽어 줄 글: 이름, 기원, 힘, 대가를 이어 붙입니다. 대가가 없으면(null) filter(Boolean)이 빼 줍니다.
  const lore = [`${relic.name}.`, relic.origin, relic.power, relic.price].filter(Boolean).join(" ");

  return (
    <div className={`vault-theme theme-dark ${styles.page}`}>
      <section className={styles.hero} aria-labelledby="relic-name">
        {/* 흐린 배경. 같은 그림을 크게 깔아 분위기를 만드는 장식입니다. */}
        <div className={styles.backdrop} aria-hidden="true">
          {image && (
            <SafeImage
              src={image.src}
              alt=""
              fill
              // 어차피 흐리게 보이므로 작은 크기(화면 폭의 1/4)로 받습니다.
              sizes="25vw"
              unoptimized={skipsOptimization(image.src)}
              className={styles.backdropImage}
            />
          )}
        </div>

        <header className={styles.top}>
          {/* heading={false}: 이 화면의 h1은 유물 이름이므로 워드마크는 전시실로 돌아가는 링크가 됩니다. */}
          <VaultMasthead count={relics.length} heading={false} />
          <VaultMenu
            lead={
              <Link href="/vault" className={styles.back}>
                캔버스로 돌아가기
              </Link>
            }
          />
        </header>

        <div className={styles.grid}>
          <div className={styles.identity}>
            <p className={styles.no} lang="en">
              N°{relicNo(relic.order)}
            </p>
            {/* data-size: CSS가 이 값을 보고 글자 크기를 정합니다. */}
            <h1 id="relic-name" className={styles.name} data-size={nameSize(relic.name)}>
              {relic.name}
            </h1>
            <p className={styles.nameEn} lang="en">
              {relic.nameEn}
            </p>
          </div>

          <dl className={styles.origins}>
            <div>
              <dt>전하는 문헌</dt>
              <dd>{relic.source}</dd>
            </div>
            <div>
              <dt>계열 · 갈래</dt>
              <dd>
                {pantheon ? `${pantheon.name} · ` : ""}
                {RELIC_KIND_LABEL[relic.kind]}
              </dd>
            </div>
          </dl>

          <figure className={styles.panel}>
            {image ? (
              <SafeImage
                src={image.src}
                // 이 화면의 주인공 그림이라 내용을 설명하는 대체 텍스트를 넣습니다.
                alt={image.alt}
                fill
                sizes="(min-width: 1024px) 34vw, 92vw"
                // 첫 화면의 가장 큰 그림(LCP)이라 바로, 먼저 받습니다.
                loading="eager"
                fetchPriority="high"
                unoptimized={skipsOptimization(image.src)}
                className={styles.panelImage}
              />
            ) : (
              // 그림이 없는 유물: 영문 이름 첫 글자를 새긴 빈 진열장
              <div className={styles.empty}>
                <span aria-hidden="true" className={styles.glyph} lang="en">
                  {monogram(relic.nameEn)}
                </span>
                <figcaption>전하는 그림이 없는 유물</figcaption>
              </div>
            )}
          </figure>

          <div className={styles.player}>
            <LorePlayer text={lore} />
          </div>

          <div className={styles.story}>
            <p className={styles.label}>힘</p>
            {/* 긴 글일 때만 data-long 속성을 붙입니다(false 대신 undefined를 줘 속성 자체를 없앱니다). */}
            <p className={styles.gist} data-long={relic.power.length > LONG_GIST || undefined}>
              {relic.power}
            </p>
            <dl className={styles.facts}>
              <div>
                <dt>기원</dt>
                <dd>{relic.origin}</dd>
              </div>
              {relic.price && (
                <div>
                  <dt>대가</dt>
                  <dd>{relic.price}</dd>
                </div>
              )}
              {owners.length > 0 && (
                <div>
                  <dt>지닌 이</dt>
                  <dd>
                    <ul className={styles.owners}>
                      {owners.map((figure) => (
                        <li key={figure.slug}>
                          <Link href={`/figures/${figure.slug}`} className={styles.link}>
                            {figure.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </section>

      {neighbors && (
        <nav className={styles.pager} aria-label="다른 유물">
          {/* rel="prev"·"next": 이 링크가 순서상 앞·뒤 문서라는 것을 알립니다. */}
          <Link href={`/vault/${neighbors.prev.slug}`} className={styles.pagerLink} rel="prev">
            <span className={styles.pagerLabel}>이전 유물</span>
            {neighbors.prev.name}
          </Link>
          <Link
            href={`/vault/${neighbors.next.slug}`}
            className={`${styles.pagerLink} ${styles.pagerNext}`}
            rel="next"
          >
            <span className={styles.pagerLabel}>다음 유물</span>
            {neighbors.next.name}
          </Link>
        </nav>
      )}

      <SiteFooter />
    </div>
  );
}
