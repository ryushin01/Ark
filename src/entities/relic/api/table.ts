import { createRepository, enumOf } from "@/shared/api/index.server";

import { type Relic, RELIC_KINDS } from "../model/types";
import { MOCK_RELICS } from "./mock-data";

import "server-only";

/** 갈래 값의 규칙. 한 번 만들어 두고 행마다 다시 씁니다. */
const kindSchema = enumOf(RELIC_KINDS);

/** 신화 속 유물 저장소 (Supabase `relics` 또는 메모리 목업). 구조 설명은 figure/api/table.ts에 있습니다. */
export const relicRepository = createRepository<"relics", Relic>({
  table: "relics",
  keyColumn: "slug",
  keyOf: (relic) => relic.slug,
  seed: MOCK_RELICS,
  toRow: (relic) => ({
    slug: relic.slug,
    name: relic.name,
    name_en: relic.nameEn,
    kind: relic.kind,
    figure_slugs: relic.figureSlugs,
    origin: relic.origin,
    power: relic.power,
    price: relic.price,
    source: relic.source,
    exhibit_id: relic.exhibitId,
    sort_order: relic.order,
  }),
  fromRow: (row) => ({
    slug: row.slug,
    name: row.name,
    nameEn: row.name_en,
    // DB에서는 그냥 글자라, 정해진 갈래인지 실제로 검사합니다. 아니면 예외가 나고 이 행은 건너뜁니다.
    kind: kindSchema.parse(row.kind),
    figureSlugs: row.figure_slugs,
    origin: row.origin,
    power: row.power,
    price: row.price,
    source: row.source,
    exhibitId: row.exhibit_id,
    order: row.sort_order,
  }),
});
