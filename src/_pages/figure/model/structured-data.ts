// 검색 엔진이 읽는 구조화 데이터(JSON-LD, schema.org)를 만드는 코드입니다. 화면에는 보이지 않습니다.
import { kindLabel } from "@/entities/figure";
import { SITE } from "@/shared/config";

import type { Figure } from "@/entities/figure";
import type { Pantheon } from "@/entities/pantheon";

/** 상대 경로를 운영 주소가 붙은 절대 주소로 바꿉니다. */
const url = (path: string) => new URL(path, SITE.url).toString();

/** 구조화 데이터에 넣을 대표 그림(있을 때만) */
type FigureImage = { src: string; alt: string };

/**
 * 신·인물 화면의 구조화 데이터입니다. 화면의 이동 경로(홈 > 계열 > 이름)와 소개 글을
 * 검색 엔진이 읽을 수 있는 모양으로 전합니다.
 */
export function figureStructuredData(
  figure: Figure,
  pantheon: Pick<Pantheon, "slug" | "name"> | undefined,
  image: FigureImage | undefined,
) {
  const page = url(`/figures/${figure.slug}`);
  // 이동 경로: 계열을 찾지 못하면 화면처럼 계열 칸을 뺍니다.
  const trail = [
    { name: "홈", item: url("/") },
    ...(pantheon ? [{ name: pantheon.name, item: url(`/pantheons/${pantheon.slug}`) }] : []),
    { name: figure.name, item: page },
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": page,
        url: page,
        headline: `${figure.name} — ${figure.epithet}`,
        description: figure.summary,
        inLanguage: "ko",
        // 글이 다루는 대상: 신화 속 존재라 사람(Person)이 아니라 일반 대상(Thing)으로 적습니다.
        about: {
          "@type": "Thing",
          name: figure.name,
          alternateName: figure.nameEn,
          description: `${kindLabel(figure)} · ${figure.epithet}`,
        },
        keywords: figure.domains.join(", "),
        // 대표 그림이 있을 때만 넣습니다.
        ...(image && {
          image: { "@type": "ImageObject", contentUrl: url(image.src), caption: image.alt },
        }),
        isPartOf: { "@type": "WebSite", name: SITE.title, url: url("/") },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: trail.map((step, index) => ({
          "@type": "ListItem",
          // position은 1부터 셉니다.
          position: index + 1,
          ...step,
        })),
      },
    ],
  };
}

/**
 * <script type="application/ld+json">에 넣을 문자열입니다. 어드민에서 쓴 글에 "</script>"가 들어 있어도
 * 스크립트가 끝나지 않도록 <를 이스케이프합니다.
 */
export const jsonLdText = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
