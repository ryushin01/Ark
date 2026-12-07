import { cacheTag } from "next/cache";
import sortBy from "lodash-es/sortBy";

import { setListCacheLife } from "@/shared/api/index.server";

import { relicRepository } from "./table";

import type { Relic } from "../model/types";

/** 유물 목록 캐시의 이름표 */
export const RELIC_TAG = "relics";

/** 모든 유물을 전시 순서대로 돌려줍니다. 결과는 캐시합니다(설명은 figure/api/queries.ts). */
export async function getRelics(): Promise<Relic[]> {
  "use cache";
  cacheTag(RELIC_TAG);
  const relics = await relicRepository.list();
  setListCacheLife(relicRepository);
  return sortBy(relics, "order");
}

/** 주소 이름으로 유물 하나를 찾습니다. 없으면 null입니다. */
export async function getRelic(slug: string): Promise<Relic | null> {
  return (await getRelics()).find((relic) => relic.slug === slug) ?? null;
}
