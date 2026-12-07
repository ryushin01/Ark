import { createRepository, enumOf } from "@/shared/api/index.server";

import { type Figure, FIGURE_KINDS, MONSTER_GRADES } from "../model/types";
import { MOCK_FIGURES } from "./mock-data";

import "server-only";

/** 분류와 등급 값의 규칙. 한 번 만들어 두고 행마다 다시 씁니다. 등급은 몬스터만 있어 null일 수 있습니다. */
const kindSchema = enumOf(FIGURE_KINDS);
const gradeSchema = enumOf(MONSTER_GRADES).nullable();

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
    // DB의 text 컬럼은 타입이 그냥 string입니다. 정해진 값인지 실제로 검사하고, 아니면 예외를 던져 이 행을 건너뜁니다.
    kind: kindSchema.parse(row.kind),
    grade: gradeSchema.parse(row.grade),
    name: row.name,
    nameEn: row.name_en,
    epithet: row.epithet,
    domains: row.domains,
    summary: row.summary,
    description: row.description,
    order: row.sort_order,
  }),
});
