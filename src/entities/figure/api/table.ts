import { createRepository } from "@/shared/api/index.server";

import { MOCK_FIGURES } from "./mock-data";

import type { Figure, FigureKind, MonsterGrade } from "../model/types";

import "server-only";

/**
 * 신·인물 저장소 (Supabase `figures` 테이블 또는 메모리 목업)
 * 제네릭 두 개: 테이블 이름("figures")과 앱에서 쓰는 모델(Figure)
 * toRow·fromRow는 이름 규칙이 다른 두 세계를 잇습니다. DB는 snake_case, 앱은 camelCase입니다.
 */
export const figureRepository = createRepository<"figures", Figure>({
  table: "figures",
  // 기본 키 컬럼과, 모델에서 그 값을 꺼내는 방법
  keyColumn: "slug",
  keyOf: (figure) => figure.slug,
  // Supabase를 쓰지 않을 때의 데이터
  seed: MOCK_FIGURES,
  // 모델 → 행 (저장할 때)
  toRow: (figure) => ({
    slug: figure.slug,
    pantheon_slug: figure.pantheonSlug,
    kind: figure.kind,
    grade: figure.grade,
    name: figure.name,
    name_en: figure.nameEn,
    epithet: figure.epithet,
    domains: figure.domains,
    summary: figure.summary,
    description: figure.description,
    sort_order: figure.order,
  }),
  // 행 → 모델 (읽을 때)
  fromRow: (row) => ({
    slug: row.slug,
    pantheonSlug: row.pantheon_slug,
    // DB의 text 컬럼은 타입이 그냥 string입니다. 넣을 때 zod가 정해진 값만 통과시키므로 여기서는 좁혀서 읽습니다.
    kind: row.kind as FigureKind,
    grade: row.grade as MonsterGrade | null,
    name: row.name,
    nameEn: row.name_en,
    epithet: row.epithet,
    domains: row.domains,
    summary: row.summary,
    description: row.description,
    order: row.sort_order,
  }),
});
