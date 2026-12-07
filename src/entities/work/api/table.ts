import { createRepository, type Json } from "@/shared/api/index.server";

import { MOCK_WORKS } from "./mock-data";

import type { Work, WorkMedium } from "../model/types";
import type { ArchiveImage } from "@/shared/lib";

import "server-only";

/** 영향받은 작품 저장소 (Supabase `works` 또는 메모리 목업). 구조 설명은 figure/api/table.ts에 있습니다. */
export const workRepository = createRepository<"works", Work>({
  table: "works",
  keyColumn: "slug",
  keyOf: (work) => work.slug,
  seed: MOCK_WORKS,
  toRow: (work) => ({
    slug: work.slug,
    title: work.title,
    title_original: work.titleOriginal,
    medium: work.medium,
    year: work.year,
    creator: work.creator,
    summary: work.summary,
    figure_slugs: work.figureSlugs,
    // 이미지 목록은 jsonb 컬럼 하나에 넣습니다. 생성된 타입("아무 JSON")과 우리 타입을 unknown을 거쳐 맞춥니다.
    images: work.images as unknown as NonNullable<Json>,
    status: work.status,
  }),
  fromRow: (row) => ({
    slug: row.slug,
    title: row.title,
    titleOriginal: row.title_original,
    medium: row.medium as WorkMedium,
    year: row.year,
    creator: row.creator,
    summary: row.summary,
    figureSlugs: row.figure_slugs,
    images: row.images as unknown as ArchiveImage[],
    // Work["status"]: Work 타입에서 status 칸의 타입("draft" | "published")만 꺼내 씁니다.
    status: row.status as Work["status"],
  }),
});
