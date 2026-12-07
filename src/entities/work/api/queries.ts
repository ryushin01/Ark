import { cacheTag } from "next/cache";

import { setListCacheLife } from "@/shared/api/index.server";

import { workRepository } from "./table";

import type { Work } from "../model/types";

/** 작품 목록 캐시의 이름표 */
export const WORK_TAG = "works";

/** 어드민용: 비공개(draft)를 포함한 모든 작품을 읽습니다. 결과는 캐시합니다(설명은 figure/api/queries.ts). */
export async function getWorks(): Promise<Work[]> {
  "use cache";
  cacheTag(WORK_TAG);
  const rows = await workRepository.list();
  setListCacheLife(workRepository);
  return rows;
}

/** 공개 화면에 보여 줄 작품만 돌려줍니다(draft 제외). 공개 화면은 반드시 이 함수를 씁니다. */
export async function getPublishedWorks(): Promise<Work[]> {
  const works = await getWorks();
  return works.filter((work) => work.status === "published");
}

/** 한 신·인물의 영향을 받은 공개 작품 */
export async function getWorksByFigure(figureSlug: string): Promise<Work[]> {
  const works = await getPublishedWorks();
  return works.filter((work) => work.figureSlugs.includes(figureSlug));
}

/** 주소 이름으로 작품 하나를 찾습니다(어드민용, 비공개 포함). 없으면 null입니다. */
export async function getWork(slug: string): Promise<Work | null> {
  const works = await getWorks();
  return works.find((work) => work.slug === slug) ?? null;
}
