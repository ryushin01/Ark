import { cacheTag } from "next/cache";

import { setListCacheLife } from "@/shared/api/index.server";

import { exhibitRepository } from "./table";

import type { Exhibit } from "../model/types";

/** 소장 자료 목록 캐시의 이름표 */
export const EXHIBIT_TAG = "exhibits";

/** 모든 소장 자료를 읽습니다. 결과는 캐시합니다(설명은 figure/api/queries.ts). */
export async function getExhibits(): Promise<Exhibit[]> {
  "use cache";
  cacheTag(EXHIBIT_TAG);
  const rows = await exhibitRepository.list();
  setListCacheLife(exhibitRepository);
  return rows;
}

/** 한 신·인물의 자료만 골라냅니다. */
export async function getExhibitsByFigure(figureSlug: string): Promise<Exhibit[]> {
  const exhibits = await getExhibits();
  return exhibits.filter((exhibit) => exhibit.figureSlug === figureSlug);
}

/** id로 자료 하나를 찾습니다. 없으면 null입니다. */
export async function getExhibit(id: string): Promise<Exhibit | null> {
  const exhibits = await getExhibits();
  return exhibits.find((exhibit) => exhibit.id === id) ?? null;
}
