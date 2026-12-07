import { createRepository, enumOf } from "@/shared/api/index.server";

import { CONTINENTS, type Pantheon } from "../model/types";
import { MOCK_PANTHEONS } from "./mock-data";

import "server-only";

/** 대륙 값의 규칙. 한 번 만들어 두고 행마다 다시 씁니다. */
const continentSchema = enumOf(CONTINENTS);

/** 신화 계열 저장소 (Supabase `pantheons` 또는 메모리 목업). 구조 설명은 figure/api/table.ts에 있습니다. */
export const pantheonRepository = createRepository<"pantheons", Pantheon>({
  table: "pantheons",
  keyColumn: "slug",
  keyOf: (pantheon) => pantheon.slug,
  seed: MOCK_PANTHEONS,
  // 모델(camelCase) → 행(snake_case)
  toRow: (pantheon) => ({
    slug: pantheon.slug,
    name: pantheon.name,
    name_en: pantheon.nameEn,
    region: pantheon.region,
    continent: pantheon.continent,
    earliest_source: pantheon.earliestSource,
    era_label: pantheon.eraLabel,
    era_year: pantheon.eraYear,
    summary: pantheon.summary,
    description: pantheon.description,
    cover_exhibit_id: pantheon.coverExhibitId,
  }),
  // 행 → 모델
  fromRow: (row) => ({
    slug: row.slug,
    name: row.name,
    nameEn: row.name_en,
    region: row.region,
    // DB에서는 그냥 글자라, 정해진 대륙인지 실제로 검사합니다. 아니면 예외가 나고 이 행은 건너뜁니다.
    continent: continentSchema.parse(row.continent),
    earliestSource: row.earliest_source,
    eraLabel: row.era_label,
    eraYear: row.era_year,
    summary: row.summary,
    description: row.description,
    coverExhibitId: row.cover_exhibit_id,
  }),
});
