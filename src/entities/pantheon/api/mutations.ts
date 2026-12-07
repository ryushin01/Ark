import { pantheonRepository } from "./table";

import type { NewPantheonInput, PantheonInput } from "../model/schema";
import type { Pantheon } from "../model/types";

import "server-only";

/**
 * 신화 계열을 고칩니다. 대상이 없으면 null입니다.
 * 입력에는 slug가 없으므로(만든 뒤 바꾸지 않음) 지금 값을 읽어 와 그 위에 입력을 덮어씁니다.
 */
export async function updatePantheon(slug: string, input: PantheonInput) {
  const current = await pantheonRepository.find(slug);
  if (!current) return null;
  return pantheonRepository.update(slug, { ...current, ...input });
}

/** 신화 계열을 새로 만듭니다. 같은 주소 이름이 이미 있으면 "duplicate"입니다. */
export async function createPantheon(input: NewPantheonInput): Promise<Pantheon | "duplicate"> {
  return pantheonRepository.insert(input);
}

/** 신화 계열을 지웁니다. 지웠으면 true입니다. */
export async function deletePantheon(slug: string) {
  return pantheonRepository.remove(slug);
}
