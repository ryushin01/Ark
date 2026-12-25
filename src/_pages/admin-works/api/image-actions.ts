// 이 파일의 함수는 모두 서버 액션입니다.
"use server";

// refresh: 지금 화면을 새 데이터로 다시 그리게 합니다. updateTag: 이름표가 붙은 캐시를 바로 버립니다.
import { refresh, updateTag } from "next/cache";
import { z } from "zod";

import { changeWorkImages, getWork, WORK_TAG } from "@/entities/work/index.server";
import { checkImageFile, removeStoredImage, uploadImage } from "@/shared/api/index.server";
import { checkWritePermission } from "@/shared/auth/index.server";
import {
  fieldError,
  fieldErrorsState,
  type FormState,
  optionalText,
  readForm,
  toFieldErrors,
  withValues,
} from "@/shared/lib";

/** 이미지와 함께 받는 정보의 규칙. 이 화면에서만 쓰므로 엔티티가 아니라 여기에 둡니다. */
const imageInfoSchema = z.object({
  alt: z
    .string()
    .trim()
    .min(5, "대체 텍스트는 이미지가 무엇을 보여 주는지 5자 이상으로 설명해 주세요."),
  artist: optionalText(),
  license: z.string().trim().min(1, "권리 표기를 입력해 주세요. 예) © 2004 TYPE-MOON"),
  sourceUrl: z.url("출처 주소를 https://로 시작하는 주소로 입력해 주세요."),
});

/** 그사이 작품이 지워졌을 때 돌려주는 결과 */
const DELETED_WORK: FormState = { status: "error", message: "이미 삭제된 작품입니다." };

/**
 * 작품 이미지 추가
 * 작품 일러스트는 저작권자가 있으므로 권리 표기와 출처를 반드시 함께 받습니다.
 * 아카이브는 기능 플래그로 숨겨져 있어, 플래그를 켜기 전까지 공개 화면에 나오지 않습니다.
 */
export async function addWorkImageAction(
  slug: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = readForm(formData, ["alt", "artist", "license", "sourceUrl"]);
  const denied = await checkWritePermission();
  if (denied) return withValues(denied, values);

  // 파일과 글자 칸을 모두 검사한 뒤, 오류를 합쳐 한 번에 보여 줍니다.
  const upload = formData.get("image");
  const fileProblem = checkImageFile(upload);
  const parsed = imageInfoSchema.safeParse(values);
  // checkImageFile이 문제없다고 했으면 upload는 File입니다. instanceof로 한 번 더 확인해 타입을 좁힙니다.
  if (!parsed.success || fileProblem || !(upload instanceof File)) {
    const fieldErrors: Record<string, string[]> = {};
    if (!parsed.success) {
      // zod 오류를 칸별로 옮겨 담습니다. 값이 없는 칸(undefined)은 건너뜁니다.
      for (const [name, messages] of Object.entries(
        toFieldErrors(parsed.error).fieldErrors ?? {},
      )) {
        if (messages) fieldErrors[name] = messages;
      }
    }
    if (fileProblem) fieldErrors.image = [fileProblem];
    return withValues(fieldErrorsState(fieldErrors), values);
  }

  const work = await getWork(slug);
  if (!work) return DELETED_WORK;

  // 1) 그림 올리기. 경로에 시각을 붙여 매번 새 파일로 올립니다.
  const uploaded = await uploadImage(upload, `works/${slug}-${Date.now()}.jpg`);
  if (!uploaded.ok) return fieldError(values, uploaded.message, "image", uploaded.message);

  // 2) DB에 저장. 올리기 전에 읽은 목록이 아니라 저장 직전의 목록 뒤에 새 그림을 붙입니다(그사이 다른 추가·삭제를 지우지 않게).
  const { alt, artist, license, sourceUrl } = parsed.data;
  const added = {
    ...uploaded.image,
    alt,
    credit: { artist, license, licenseUrl: null, sourceUrl },
  };
  let saved: Awaited<ReturnType<typeof changeWorkImages>>;
  try {
    saved = await changeWorkImages(slug, (images) => [...images, added]);
  } catch (error) {
    // DB에 저장하지 못하면 방금 올린 이미지를 지웁니다(보상 삭제). 지우지 못해도 로그만 남깁니다.
    await removeStoredImage(uploaded.image.src);
    throw error;
  }
  if (!saved) {
    // 올리는 사이 작품이 지워졌습니다.
    await removeStoredImage(uploaded.image.src);
    return DELETED_WORK;
  }
  updateTag(WORK_TAG);
  // 같은 화면에 머무르므로(다른 저장 액션처럼 목록으로 떠나지 않음), 이미지 목록이 새 데이터로 다시 그려지게 합니다.
  refresh();
  // submittedAt을 주면 폼이 새로 만들어져 입력 칸이 비워집니다.
  return { status: "success", message: "이미지를 추가했습니다.", submittedAt: Date.now() };
}

/** 작품 이미지 삭제 (Storage 파일도 지웁니다) */
export async function removeWorkImageAction(slug: string, src: string): Promise<FormState> {
  const denied = await checkWritePermission();
  if (denied) return denied;
  const work = await getWork(slug);
  if (!work) return DELETED_WORK;
  // DB에서 먼저 빼고(저장 직전의 목록에서 그 그림만 뺌), 그다음 파일을 지웁니다.
  await changeWorkImages(slug, (images) => images.filter((image) => image.src !== src));
  await removeStoredImage(src);
  updateTag(WORK_TAG);
  refresh();
  return { status: "success", message: "이미지를 삭제했습니다." };
}
