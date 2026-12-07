import { exhibitRepository } from "./table";

import type { ExhibitInput } from "../model/schema";
import type { Exhibit } from "../model/types";
import type { ThumbImage } from "@/shared/lib";

import "server-only";

/**
 * 폼의 입력값을 "자료 정보"와 "이미지에 딸린 정보(대체 텍스트·출처)"로 나눕니다.
 * 폼에서는 한 줄로 늘어선 칸이지만, 모델에서는 image 안에 묶여 있기 때문입니다.
 * `...fields`는 앞에서 꺼낸 것을 뺀 "나머지 전부"입니다.
 */
function splitInput({ alt, artist, license, licenseUrl, sourceUrl, ...fields }: ExhibitInput) {
  return { fields, alt, credit: { artist, license, licenseUrl, sourceUrl } };
}

/** 입력값과 올린 이미지 파일 정보(주소·크기)로 자료를 만듭니다. 같은 id가 있으면 "duplicate"입니다. */
export async function createExhibit(
  id: string,
  input: ExhibitInput,
  file: ThumbImage,
): Promise<Exhibit | "duplicate"> {
  const { fields, alt, credit } = splitInput(input);
  return exhibitRepository.insert({ id, ...fields, image: { ...file, alt, credit } });
}

/** 자료의 설명과 출처를 고칩니다. 새 이미지 파일이 있으면 그림도 바꿉니다. 대상이 없으면 null입니다. */
export async function updateExhibit(
  id: string,
  input: ExhibitInput,
  file?: ThumbImage,
): Promise<Exhibit | null> {
  const current = await exhibitRepository.find(id);
  if (!current) return null;
  const { fields, alt, credit } = splitInput(input);
  return exhibitRepository.update(id, {
    // 지금 값 위에 입력을 덮어씁니다.
    ...current,
    ...fields,
    // 그림은 지금 것을 바탕으로, 새 파일이 있을 때만 주소·크기를 바꿉니다(undefined를 펼치면 아무 일도 없습니다).
    image: { ...current.image, ...file, alt, credit: { ...current.image.credit, ...credit } },
  });
}

/** 자료를 지웁니다. 지웠으면 true입니다. */
export async function deleteExhibit(id: string) {
  return exhibitRepository.remove(id);
}
