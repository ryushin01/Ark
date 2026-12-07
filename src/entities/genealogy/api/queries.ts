import { cacheTag } from "next/cache";

import { setListCacheLife } from "@/shared/api/index.server";

import { genealogyRepository } from "./table";

import type { Genealogy } from "../model/types";

/** 계보 목록 캐시의 이름표 */
export const GENEALOGY_TAG = "genealogies";

/** 모든 계보를 읽습니다. 결과는 캐시합니다(설명은 figure/api/queries.ts). */
export async function getGenealogies(): Promise<Genealogy[]> {
  "use cache";
  cacheTag(GENEALOGY_TAG);
  const rows = await genealogyRepository.list();
  setListCacheLife(genealogyRepository);
  return rows;
}

/** 한 계열의 계보를 돌려줍니다. 없거나 비어 있으면 null이라, 화면은 null일 때 계보 절을 그리지 않으면 됩니다. */
export async function getGenealogy(pantheonSlug: string): Promise<Genealogy | null> {
  const genealogy = (await getGenealogies()).find((item) => item.pantheonSlug === pantheonSlug);
  return genealogy && genealogy.roots.length > 0 ? genealogy : null;
}
