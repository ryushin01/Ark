import groupBy from "lodash-es/groupBy";

import { getExhibits } from "@/entities/exhibit/index.server";
import { fieldsOf, kindLabel } from "@/entities/figure";
import { getFigures } from "@/entities/figure/index.server";
import { getPantheons } from "@/entities/pantheon/index.server";
import { getRelics } from "@/entities/relic/index.server";
import { toThumb } from "@/shared/lib";
import { RevealText } from "@/shared/ui";
import { SiteFooter } from "@/widgets/site-footer";

import { FigureSearch } from "./FigureSearch";
import styles from "./FigureSearchPage.module.css";

import type { SearchItem } from "../model/search";
import type { Metadata } from "next";

export const figureSearchMetadata: Metadata = {
  title: "신과 영웅 찾기",
  // 검색 주소(?q=…)는 같은 화면이므로 기본 주소로 모읍니다.
  alternates: { canonical: "/figures" },
  description:
    "세계 신화의 신과 영웅을 이름, 별칭, 관장 영역, 지닌 유물, 대륙, 분류로 찾습니다. 초성으로도 찾을 수 있습니다.",
};

/**
 * 모든 신·인물을 이름·영역·유물·대륙으로 찾는 화면입니다. 순서는 계열 연대기 순서를 따릅니다.
 * 서버에서 찾기 대상 목록을 한 번 만들어 넘기고, 거르기는 브라우저(FigureSearch)가 합니다.
 * 그래서 글자를 칠 때마다 서버에 묻지 않고 바로 결과가 바뀝니다.
 */
export async function FigureSearchPage() {
  // 네 가지를 동시에 읽습니다(워터폴 방지).
  const [pantheons, figures, exhibits, relics] = await Promise.all([
    getPantheons(),
    getFigures(),
    getExhibits(),
    getRelics(),
  ]);

  // 찾기용 표를 한 번씩만 만들어 둡니다(신마다 전체 목록을 다시 훑지 않도록).
  /** 계열의 주소 이름 → 그 계열의 신·인물 */
  const figuresByPantheon = groupBy(figures, "pantheonSlug");
  /** 신의 주소 이름 → 그 신의 자료들 */
  const exhibitsByFigure = groupBy(exhibits, "figureSlug");
  /** 신의 주소 이름 → 지니거나 관련된 유물 이름(한글·영문) */
  const relicNames = new Map<string, string[]>();
  for (const relic of relics) {
    for (const slug of relic.figureSlugs) {
      // 이미 있는 배열에 더하고, 없으면 새 배열을 만들어 넣습니다.
      const names = relicNames.get(slug) ?? [];
      names.push(relic.name, relic.nameEn);
      relicNames.set(slug, names);
    }
  }

  // 계열(연대순)마다 그 계열의 신들을 이어 붙입니다. flatMap은 배열의 배열을 한 겹으로 펼쳐 줍니다.
  const items: SearchItem[] = pantheons.flatMap((pantheon) =>
    (figuresByPantheon[pantheon.slug] ?? []).map((figure) => {
      const own = exhibitsByFigure[figure.slug] ?? [];
      const [first] = own;
      return {
        slug: figure.slug,
        name: figure.name,
        nameEn: figure.nameEn,
        epithet: figure.epithet,
        kind: figure.kind,
        kindLabel: kindLabel(figure),
        image: first ? toThumb(first.image) : null,
        exhibitCount: own.length,
        domains: figure.domains,
        fields: fieldsOf(figure).map((field) => field.label),
        pantheonName: pantheon.name,
        continent: pantheon.continent,
        relics: relicNames.get(figure.slug) ?? [],
      };
    }),
  );

  return (
    <>
      <header className={`${styles.header} px-global`}>
        <p className={styles.eyebrow}>
          <span lang="en">Search</span> · 신화 {pantheons.length}개 계열
        </p>
        <RevealText as="h1" mode="words" text="신과 영웅 찾기" className={styles.title} />
      </header>
      {/* 눈에 보이는 제목이 없는 구역이라 aria-label로 이름을 줍니다. */}
      <section className={`${styles.results} px-global`} aria-label="찾기와 결과">
        <FigureSearch items={items} />
      </section>
      <SiteFooter />
    </>
  );
}
