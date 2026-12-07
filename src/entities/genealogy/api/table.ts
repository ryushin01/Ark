import { createRepository } from "@/shared/api/index.server";

import { genealogyNodesSchema } from "../model/schema";
import { MOCK_GENEALOGIES } from "./mock-data";

import type { Genealogy } from "../model/types";

import "server-only";

/** 계보 저장소 (Supabase `genealogies` 또는 메모리 목업). 구조 설명은 figure/api/table.ts에 있습니다. */
export const genealogyRepository = createRepository<"genealogies", Genealogy>({
  table: "genealogies",
  // 계열마다 계보가 하나라 계열의 주소 이름이 기본 키입니다.
  keyColumn: "pantheon_slug",
  keyOf: (genealogy) => genealogy.pantheonSlug,
  seed: MOCK_GENEALOGIES,
  toRow: (genealogy) => ({
    pantheon_slug: genealogy.pantheonSlug,
    source: genealogy.source,
    // 사람들의 나무 구조를 jsonb 컬럼 하나에 통째로 넣습니다.
    roots: genealogy.roots,
  }),
  fromRow: (row) => ({
    pantheonSlug: row.pantheon_slug,
    source: row.source,
    // jsonb는 타입이 "아무 JSON"입니다. 넣을 때와 같은 규칙으로 읽을 때도 모양을 검사합니다.
    roots: genealogyNodesSchema.parse(row.roots),
  }),
});
