import { z } from "zod";

import { archiveImageSchema, createRepository, enumOf, type Json } from "@/shared/api/index.server";

import { type Work, WORK_MEDIUMS } from "../model/types";
import { MOCK_WORKS } from "./mock-data";

import "server-only";

/** 매체·상태·그림 목록의 규칙. 한 번 만들어 두고 행마다 다시 씁니다. */
const mediumSchema = enumOf(WORK_MEDIUMS);
const statusSchema = enumOf(["draft", "published"]);
const imagesSchema = z.array(archiveImageSchema);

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
    // 정해진 매체·상태인지, 그림 목록(jsonb)의 모양이 맞는지 실제로 검사합니다. 아니면 이 행은 건너뜁니다.
    medium: mediumSchema.parse(row.medium),
    year: row.year,
    creator: row.creator,
    summary: row.summary,
    figureSlugs: row.figure_slugs,
    images: imagesSchema.parse(row.images),
    status: statusSchema.parse(row.status),
  }),
});
