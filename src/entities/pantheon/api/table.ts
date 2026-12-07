import { createRepository } from "@/shared/api/index.server";

import { MOCK_PANTHEONS } from "./mock-data";

import type { Continent, Pantheon } from "../model/types";

import "server-only";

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
    // DB에서는 그냥 글자지만, 넣을 때 zod가 정해진 대륙만 통과시킵니다.
    continent: row.continent as Continent,
    earliestSource: row.earliest_source,
    eraLabel: row.era_label,
    eraYear: row.era_year,
    summary: row.summary,
    description: row.description,
    coverExhibitId: row.cover_exhibit_id,
  }),
});
