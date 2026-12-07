import { cacheTag } from "next/cache";
import sortBy from "lodash-es/sortBy";

import { setListCacheLife } from "@/shared/api/index.server";

import { motifRepository } from "./table";

import type { Motif } from "../model/types";

/** 모티프 목록 캐시의 이름표 */
export const MOTIF_TAG = "motifs";

/** 모든 모티프를 화면에 놓이는 순서대로 돌려줍니다. 결과는 캐시합니다(설명은 figure/api/queries.ts). */
export async function getMotifs(): Promise<Motif[]> {
  "use cache";
  cacheTag(MOTIF_TAG);
  const motifs = await motifRepository.list();
  setListCacheLife(motifRepository);
  return sortBy(motifs, "order");
}

/** 주소 이름으로 모티프 하나를 찾습니다. 없으면 null입니다. */
export async function getMotif(slug: string): Promise<Motif | null> {
  return (await getMotifs()).find((motif) => motif.slug === slug) ?? null;
}
