// cacheTag: 캐시에 이름표를 붙입니다. 나중에 그 이름표로 캐시를 버릴 수 있습니다(updateTag).
import { cacheTag } from "next/cache";
// lodash의 정렬 함수 하나만 가져옵니다(전체를 가져오지 않아 번들이 작습니다).
import sortBy from "lodash-es/sortBy";

import { setListCacheLife } from "@/shared/api/index.server";

import { figureRepository } from "./table";

import type { Figure } from "../model/types";

/** 신·인물 목록 캐시의 이름표. 어드민에서 저장하면 이 이름표로 캐시를 버립니다. */
export const FIGURE_TAG = "figures";

/**
 * 모든 신·인물을 읽습니다.
 * 함수 맨 위의 "use cache"가 결과를 캐시하게 합니다(Next.js 16 Cache Components).
 * 여러 화면이 이 함수를 불러도 데이터베이스는 캐시가 살아 있는 동안 한 번만 읽습니다.
 */
export async function getFigures(): Promise<Figure[]> {
  "use cache";
  cacheTag(FIGURE_TAG);
  const rows = await figureRepository.list();
  // 읽은 "뒤에" 수명을 정합니다. 이번 읽기가 내장 데이터로 대신됐는지에 따라 달라지기 때문입니다.
  setListCacheLife(figureRepository);
  return rows;
}

// 아래 두 함수는 전체 목록(캐시됨)에서 골라냅니다. 조건마다 DB를 따로 읽지 않으므로 캐시가 하나로 충분합니다.

/** 한 계열에 속한 신·인물을 정해 둔 순서대로 돌려줍니다. */
export async function getFiguresByPantheon(pantheonSlug: string): Promise<Figure[]> {
  const figures = await getFigures();
  return sortBy(
    figures.filter((figure) => figure.pantheonSlug === pantheonSlug),
    "order",
  );
}

/** 주소 이름으로 한 명을 찾습니다. 없으면 null입니다. */
export async function getFigure(slug: string): Promise<Figure | null> {
  const figures = await getFigures();
  // find는 못 찾으면 undefined를 주므로 `??`로 null로 바꿉니다.
  return figures.find((figure) => figure.slug === slug) ?? null;
}
