import { archiveImageSchema, createRepository, enumOf, type Json } from "@/shared/api/index.server";

import { type Exhibit, EXHIBIT_KINDS } from "../model/types";
import { MOCK_EXHIBITS } from "./mock-data";

import "server-only";

/** 분류 값의 규칙. 한 번 만들어 두고 행마다 다시 씁니다. */
const kindSchema = enumOf(EXHIBIT_KINDS);

/** 소장 자료 저장소 (Supabase `exhibits` 또는 메모리 목업). 구조 설명은 figure/api/table.ts에 있습니다. */
export const exhibitRepository = createRepository<"exhibits", Exhibit>({
  table: "exhibits",
  keyColumn: "id",
  keyOf: (exhibit) => exhibit.id,
  seed: MOCK_EXHIBITS,
  toRow: (exhibit) => ({
    id: exhibit.id,
    figure_slug: exhibit.figureSlug,
    title: exhibit.title,
    kind: exhibit.kind,
    date_label: exhibit.dateLabel,
    holder: exhibit.holder,
    note: exhibit.note,
    // image는 DB의 jsonb 컬럼 하나에 통째로 넣습니다. 생성된 타입은 "아무 JSON"(Json)이라
    // 우리 타입(ArchiveImage)과 바로 맞지 않아, unknown을 거쳐 바꿔 줍니다. 모양은 입력 검사(zod)가 보장합니다.
    image: exhibit.image as unknown as NonNullable<Json>,
  }),
  fromRow: (row) => ({
    id: row.id,
    figureSlug: row.figure_slug,
    title: row.title,
    // 정해진 분류인지, 그림(jsonb)이 필요한 칸을 다 가졌는지 실제로 검사합니다. 아니면 이 행은 건너뜁니다.
    kind: kindSchema.parse(row.kind),
    dateLabel: row.date_label,
    holder: row.holder,
    note: row.note,
    image: archiveImageSchema.parse(row.image),
  }),
});
