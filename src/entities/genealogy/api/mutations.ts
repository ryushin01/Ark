import { genealogyRepository } from "./table";

import type { Genealogy } from "../model/types";

import "server-only";

/**
 * 계보를 저장합니다. 없으면 만들고, 있으면 고칩니다(계열마다 계보는 하나뿐이라 "만들기"와 "고치기"를 나누지 않습니다).
 */
export async function saveGenealogy(genealogy: Genealogy) {
  const current = await genealogyRepository.find(genealogy.pantheonSlug);
  if (current) return genealogyRepository.update(genealogy.pantheonSlug, genealogy);
  return genealogyRepository.insert(genealogy);
}
