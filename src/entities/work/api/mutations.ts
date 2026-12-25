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

/**
 * 작품의 이미지 목록을 "지금 저장된 목록"에서 고칩니다(추가·삭제).
 * 화면이 예전에 읽어 둔 목록으로 통째로 덮어쓰면 그사이 다른 관리자가 한 추가·삭제가 사라지므로,
 * 저장 직전에 캐시를 거치지 않고 다시 읽은 목록에 change를 적용합니다.
 * (읽기와 쓰기 사이의 아주 짧은 틈까지 막으려면 DB 함수가 필요합니다. docs/DEVELOPMENT.md의 "어드민")
 */
export async function changeWorkImages(
  slug: string,
  change: (images: ArchiveImage[]) => ArchiveImage[],
): Promise<Work | null> {
  const current = await workRepository.find(slug);
  if (!current) return null;
  return workRepository.update(slug, { ...current, images: change(current.images) });
}

/** 작품의 이미지 목록을 통째로 바꿉니다. 지금 목록과 상관없이 정해진 목록으로 맞출 때만 씁니다. */
export async function setWorkImages(slug: string, images: ArchiveImage[]): Promise<Work | null> {
  return changeWorkImages(slug, () => images);
}

/** 작품을 지웁니다. 지웠으면 true입니다. */
export async function deleteWork(slug: string) {
  return workRepository.remove(slug);
}
