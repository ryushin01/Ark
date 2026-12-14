import { describe, expect, it } from "vitest";

import { SITE } from "@/shared/config";

import { figureStructuredData, jsonLdText } from "./structured-data";

import type { Figure } from "@/entities/figure";

const thor: Figure = {
  slug: "thor",
  pantheonSlug: "norse",
  kind: "god",
  grade: null,
  name: "토르",
  nameEn: "Thor",
  epithet: "천둥의 신",
  domains: ["천둥", "힘"],
  summary: "묠니르를 든 천둥의 신입니다.",
  description: ["첫 문단"],
  order: 2,
};
const norse = { slug: "norse", name: "북유럽 신화" };

describe("신·인물 화면의 구조화 데이터", () => {
  it("이동 경로를 홈 > 계열 > 이름 순서의 절대 주소로 적는다", () => {
    const [, breadcrumb] = figureStructuredData(thor, norse, undefined)["@graph"];
    expect(breadcrumb.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "홈", item: `${SITE.url}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "북유럽 신화",
        item: `${SITE.url}/pantheons/norse`,
      },
      { "@type": "ListItem", position: 3, name: "토르", item: `${SITE.url}/figures/thor` },
    ]);
  });

  it("계열을 찾지 못하면 이동 경로에서 계열 칸을 뺀다", () => {
    const [, breadcrumb] = figureStructuredData(thor, undefined, undefined)["@graph"];
    expect(breadcrumb.itemListElement).toEqual([
      expect.objectContaining({ position: 1, name: "홈" }),
      expect.objectContaining({ position: 2, name: "토르" }),
    ]);
  });

  it("소개 글과 대표 그림을 절대 주소로 담는다", () => {
    const [article] = figureStructuredData(thor, norse, {
      src: "/images/thor.jpg",
      alt: "토르 조각",
    })["@graph"];
    expect(article).toMatchObject({
      "@type": "Article",
      url: `${SITE.url}/figures/thor`,
      headline: "토르 — 천둥의 신",
      description: "묠니르를 든 천둥의 신입니다.",
      about: { "@type": "Thing", name: "토르", alternateName: "Thor" },
      keywords: "천둥, 힘",
      image: { contentUrl: `${SITE.url}/images/thor.jpg`, caption: "토르 조각" },
    });
  });

  it("그림이 없으면 image를 넣지 않는다", () => {
    const [article] = figureStructuredData(thor, norse, undefined)["@graph"];
    expect(article).not.toHaveProperty("image");
  });

  it("글 속의 </script>가 스크립트를 끝내지 못하게 <를 이스케이프한다", () => {
    const text = jsonLdText({ description: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ description: "</script><script>alert(1)</script>" });
  });
});
