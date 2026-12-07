import { relicRepository } from "./table";

import type { RelicInput } from "../model/schema";
import type { Relic } from "../model/types";

import "server-only";

/** 유물을 새로 만듭니다. 같은 주소 이름이 이미 있으면 "duplicate"입니다. */
export async function createRelic(input: RelicInput): Promise<Relic | "duplicate"> {
  return relicRepository.insert(input);
}

/** 유물을 고칩니다. 주소 이름(slug)은 그대로 두고 나머지를 고칩니다. 대상이 없으면 null입니다. */
export async function updateRelic(slug: string, input: RelicInput): Promise<Relic | null> {
  const current = await relicRepository.find(slug);
  if (!current) return null;
  // 지금 값 → 입력 → 원래 slug 순서로 덮어씁니다. 뒤에 적은 것이 이기므로 slug는 바뀌지 않습니다.
  return relicRepository.update(slug, { ...current, ...input, slug });
}

/** 유물을 지웁니다. 지웠으면 true입니다. */
export async function deleteRelic(slug: string) {
  return relicRepository.remove(slug);
}
