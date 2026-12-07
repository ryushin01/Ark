import { workRepository } from "./table";

import type { WorkInput } from "../model/schema";
import type { Work } from "../model/types";
import type { ArchiveImage } from "@/shared/lib";

import "server-only";

/** 작품을 새로 만듭니다. 이미지는 만든 뒤 따로 올리므로 빈 목록으로 시작합니다. */
export async function createWork(input: WorkInput): Promise<Work | "duplicate"> {
  return workRepository.insert({ ...input, images: [] });
}

/** 작품 정보를 고칩니다. 주소 이름(slug)과 이미지는 그대로 둡니다. 대상이 없으면 null입니다. */
export async function updateWork(slug: string, input: WorkInput): Promise<Work | null> {
  const current = await workRepository.find(slug);
  if (!current) return null;
  // 입력에는 images가 없으므로 지금 값(current)의 이미지가 그대로 남습니다.
  return workRepository.update(slug, { ...current, ...input, slug });
}

/** 작품의 이미지 목록을 통째로 바꿉니다(추가·삭제 뒤의 새 목록을 받습니다). */
export async function setWorkImages(slug: string, images: ArchiveImage[]): Promise<Work | null> {
  const current = await workRepository.find(slug);
  if (!current) return null;
  return workRepository.update(slug, { ...current, images });
}

/** 작품을 지웁니다. 지웠으면 true입니다. */
export async function deleteWork(slug: string) {
  return workRepository.remove(slug);
}
