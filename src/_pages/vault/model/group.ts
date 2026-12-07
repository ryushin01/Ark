import groupBy from "lodash-es/groupBy";
import sortBy from "lodash-es/sortBy";

import type { Relic } from "@/entities/relic";

/** 전시 목록의 한 묶음(신화 계열 하나) */
export type RelicGroup = { key: string; label: string; relics: Relic[] };

/** 계열을 모르는 유물을 모으는 묶음 */
const OTHER = { key: "other", label: "그 밖의 전승" };

/**
 * 전시 목록을 대표 주인(첫 번째 인물)의 신화 계열로 묶습니다.
 * 묶음은 처음 나온 순서대로, 묶음 안은 전시 순서대로입니다. 계열을 모르면 '그 밖의 전승'에 넣습니다.
 *
 * pantheonOf: "신의 주소 이름 → 그 신의 계열"을 알려 주는 함수. 데이터를 직접 읽지 않고 함수로 받아,
 * 이 파일은 순수 함수로 남고 테스트에서는 가짜 함수를 넣을 수 있습니다.
 */
export function groupByPantheon(
  relics: Relic[],
  pantheonOf: (figureSlug: string) => { slug: string; name: string } | undefined,
): RelicGroup[] {
  /** 유물의 대표 주인이 속한 계열. 주인이 없거나 계열을 모르면 undefined */
  const ownerPantheon = (relic: Relic) => {
    const [owner] = relic.figureSlugs;
    return owner ? pantheonOf(owner) : undefined;
  };
  // 전시 순서로 정렬한 뒤 계열로 묶습니다. groupBy는 처음 나온 순서대로 키를 만듭니다.
  const grouped = groupBy(
    sortBy(relics, "order"),
    (relic) => ownerPantheon(relic)?.slug ?? OTHER.key,
  );
  // { 계열: [유물…] } 객체를 [키, 값] 쌍의 배열로 바꿔 화면에 넘길 모양으로 만듭니다.
  return Object.entries(grouped).map(([key, members]) => {
    // 묶음의 이름은 첫 유물의 계열 이름입니다(같은 묶음은 모두 같은 계열).
    const [first] = members;
    return {
      key,
      label: (first && ownerPantheon(first)?.name) ?? OTHER.label,
      relics: members,
    };
  });
}
