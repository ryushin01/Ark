import { cacheTag } from "next/cache";
import sortBy from "lodash-es/sortBy";

import { setListCacheLife } from "@/shared/api/index.server";

import { pantheonRepository } from "./table";

import type { Pantheon } from "../model/types";

/** 신화 계열 목록 캐시의 이름표 */
export const PANTHEON_TAG = "pantheons";

/** 모든 신화 계열을 가장 이른 문헌의 시기 순으로 돌려줍니다(기원전은 음수라 오래된 것이 앞에 옵니다). */
export async function getPantheons(): Promise<Pantheon[]> {
  // 결과를 캐시합니다. 자세한 설명은 figure/api/queries.ts에 있습니다.
  "use cache";
  cacheTag(PANTHEON_TAG);
  const rows = await pantheonRepository.list();
  setListCacheLife(pantheonRepository);
  return sortBy(rows, "eraYear");
}

/** 주소 이름으로 계열 하나를 찾습니다. 없으면 null입니다. */
export async function getPantheon(slug: string): Promise<Pantheon | null> {
  const pantheons = await getPantheons();
  return pantheons.find((pantheon) => pantheon.slug === slug) ?? null;
}
