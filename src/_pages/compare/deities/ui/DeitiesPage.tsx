import groupBy from "lodash-es/groupBy";

import { getExhibits } from "@/entities/exhibit/index.server";
import { DEITY_FIELDS, fieldsOf } from "@/entities/figure";
import { getFigures } from "@/entities/figure/index.server";
import { getPantheons } from "@/entities/pantheon/index.server";
import { isAttributionFree, toThumb } from "@/shared/lib";
import { RevealText } from "@/shared/ui";
import { SiteFooter } from "@/widgets/site-footer";

import styles from "./DeitiesPage.module.css";
import { DeityFields, type FieldGroup } from "./DeityFields";

import type { Metadata } from "next";

/** 분야마다 필름에 놓는 자료 그림 수 */
const IMAGES_PER_FIELD = 8;

export const deitiesMetadata: Metadata = {
  title: "분야별 신",
  alternates: { canonical: "/deities" },
  description:
    "세계 신화의 신들을 맡은 일로 나눠 봅니다. 태양신, 달의 신, 바다의 신, 전쟁의 신, 저승의 신이 문명마다 누구인지 나란히 견줍니다.",
};

/**
 * 분야별 신: 세계의 신들을 맡은 일(태양·달·바다·전쟁·저승…)로 나눠 보여 줍니다.
 * 한 신이 여러 일을 맡으면 그 분야마다 나옵니다. 분야는 신의 "관장하는 영역"에서 계산합니다(entities/figure의 fields).
 */
export async function DeitiesPage() {
  const [pantheons, figures, exhibits] = await Promise.all([
    getPantheons(),
    getFigures(),
    getExhibits(),
  ]);
  const figuresByPantheon = groupBy(figures, "pantheonSlug");
  const exhibitsByFigure = groupBy(exhibits, "figureSlug");
  // 계열의 시대순으로 이어 붙인 신들. 분야는 한 번만 계산해 둡니다.
  const gods = pantheons.flatMap((pantheon) =>
    (figuresByPantheon[pantheon.slug] ?? [])
      .filter((figure) => figure.kind === "god")
      .map((figure) => ({ figure, pantheon, fields: fieldsOf(figure) })),
  );

  const groups: FieldGroup[] = DEITY_FIELDS.map((field) => {
    const members = gods.filter((god) => god.fields.includes(field));
    return {
      id: field.id,
      label: field.label,
      intro: field.intro,
      // 화면에 출처를 적을 자리가 없어 저작자 표기 의무가 없는 그림만 씁니다(홈의 필름과 같은 규칙).
      images: members
        .flatMap(
          ({ figure }) =>
            exhibitsByFigure[figure.slug]
              ?.map((exhibit) => exhibit.image)
              .filter(isAttributionFree)
              .slice(0, 1) ?? [],
        )
        .slice(0, IMAGES_PER_FIELD)
        .map(toThumb),
      gods: members.map(({ figure, pantheon }) => ({
        slug: figure.slug,
        name: figure.name,
        nameEn: figure.nameEn,
        epithet: figure.epithet,
        pantheonName: pantheon.name,
      })),
    };
  });

  return (
    <>
      <header className={`${styles.header} px-global`}>
        <p className={styles.eyebrow}>
          <span lang="en">Deities</span> · 신 {gods.length}명, 분야 {groups.length}가지
        </p>
        <RevealText as="h1" mode="words" text="맡은 일로 보는 신들" className={styles.title} />
        <RevealText
          className={styles.lead}
          text="해가 뜨고, 비가 내리고, 아이가 태어나고, 사람이 죽는 일마다 그 일을 맡은 신이 있었습니다. 문명은 달라도 나눠 맡은 일은 닮았습니다. 여러 일을 맡은 신은 분야마다 나옵니다."
        />
      </header>
      <DeityFields groups={groups} />
      <SiteFooter />
    </>
  );
}
