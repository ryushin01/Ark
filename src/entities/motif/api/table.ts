import { createRepository, type Json } from "@/shared/api/index.server";

import { entriesSchema, textListSchema } from "../model/schema";
import { MOCK_MOTIFS } from "./mock-data";

import type { Motif } from "../model/types";

import "server-only";

/** 원형 비교 모티프 저장소 (Supabase `motifs` 또는 메모리 목업). 구조 설명은 figure/api/table.ts에 있습니다. */
export const motifRepository = createRepository<"motifs", Motif>({
  table: "motifs",
  keyColumn: "slug",
  keyOf: (motif) => motif.slug,
  seed: MOCK_MOTIFS,
  toRow: (motif) => ({
    slug: motif.slug,
    label: motif.label,
    archetype: motif.archetype,
    common: motif.common,
    differences: motif.differences,
    // 전통별 이야기는 객체 배열입니다. 우리 타입을 DB의 "아무 JSON" 타입으로 넓혀 넘깁니다(값은 그대로).
    entries: motif.entries satisfies Json,
    sort_order: motif.order,
  }),
  fromRow: (row) => ({
    slug: row.slug,
    label: row.label,
    archetype: row.archetype,
    // jsonb는 타입이 "아무 JSON"이라, 읽을 때 모양을 실제로 검사합니다. 맞지 않으면 이 행은 건너뜁니다.
    common: textListSchema.parse(row.common),
    differences: textListSchema.parse(row.differences),
    entries: entriesSchema.parse(row.entries),
    order: row.sort_order,
  }),
});
