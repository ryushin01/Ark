import { motifRepository } from "./table";

import type { MotifInput } from "../model/schema";
import type { Motif } from "../model/types";

import "server-only";

/** 모티프를 새로 만듭니다. 같은 주소 이름이 이미 있으면 "duplicate"입니다. */
export async function createMotif(input: MotifInput): Promise<Motif | "duplicate"> {
  return motifRepository.insert(input);
}

/** 모티프를 고칩니다. 주소 이름(slug)은 그대로 두고 나머지를 고칩니다. 대상이 없으면 null입니다. */
export async function updateMotif(slug: string, input: MotifInput): Promise<Motif | null> {
  const current = await motifRepository.find(slug);
  if (!current) return null;
  return motifRepository.update(slug, { ...current, ...input, slug });
}

/** 모티프를 지웁니다. 지웠으면 true입니다. */
export async function deleteMotif(slug: string) {
  return motifRepository.remove(slug);
}
