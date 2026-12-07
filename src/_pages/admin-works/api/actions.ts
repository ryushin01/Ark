// 이 파일의 함수는 모두 서버 액션입니다.
"use server";

import { getFigures } from "@/entities/figure/index.server";
import {
  createWork,
  deleteWork,
  getWork,
  updateWork,
  WORK_TAG,
  workInputSchema,
} from "@/entities/work/index.server";
import { removeStoredImage } from "@/shared/api/index.server";
import { checkWritePermission } from "@/shared/auth/index.server";
import {
  duplicateKeyError,
  fieldError,
  formError,
  type FormState,
  readForm,
  toFieldErrors,
  withValues,
} from "@/shared/lib";
import { finishAdminAction } from "@/shared/lib/index.server";

/** 폼에서 읽을 칸 이름들(값이 하나인 칸) */
const FIELDS = [
  "slug",
  "title",
  "titleOriginal",
  "medium",
  "year",
  "creator",
  "summary",
  "status",
] as const;

/** 저장·삭제 뒤 돌아갈 목록 주소 */
const LIST = "/admin/works";

/**
 * 영향받은 작품 저장. originalSlug가 있으면 수정, 없으면 새로 만듭니다.
 * (저장 액션의 공통 순서는 admin-figures/api/actions.ts에 자세히 적었습니다.)
 */
export async function saveWorkAction(
  originalSlug: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = readForm(formData, FIELDS, ["figureSlugs"]);
  const denied = await checkWritePermission();
  if (denied) return withValues(denied, values);

  const parsed = workInputSchema.safeParse({ ...values, slug: originalSlug ?? values.slug });
  if (!parsed.success) return withValues(toFieldErrors(parsed.error), values);

  // 실제로 있는 신만 남깁니다. 검사 결과(parsed.data)를 고치지 않고 새 객체를 만듭니다.
  const known = new Set((await getFigures()).map((figure) => figure.slug));
  const input = {
    ...parsed.data,
    figureSlugs: parsed.data.figureSlugs.filter((slug) => known.has(slug)),
  };

  // 칸 하나의 모양이 아니라 "두 칸의 관계"에 대한 규칙: 공개하려면 소개가 있어야 합니다.
  if (input.status === "published" && !input.summary) {
    return fieldError(
      values,
      "공개하려면 신화와의 관계를 설명하는 소개가 필요합니다.",
      "summary",
      "공개할 작품은 소개를 입력해 주세요. 확인 중이면 비공개로 두세요.",
    );
  }

  if (originalSlug) {
    if (!(await updateWork(originalSlug, input))) {
      return formError(values, "이미 삭제된 작품입니다.");
    }
  } else if ((await createWork(input)) === "duplicate") {
    return duplicateKeyError(values, "같은 주소 이름을 쓰는 작품이 이미 있습니다.", input.slug);
  }

  finishAdminAction(WORK_TAG, LIST, "saved", input.slug);
}

/** 작품 삭제. 올려 둔 그림 파일도 함께 지웁니다. */
export async function deleteWorkAction(slug: string): Promise<FormState> {
  const denied = await checkWritePermission();
  if (denied) return denied;
  // 지우기 전에 그림 주소들을 알아 둡니다.
  const work = await getWork(slug);
  // 그림 파일은 DB에서 작품을 지운 뒤에 지웁니다(지우기가 실패하면 그림이 그대로 보이게).
  if (await deleteWork(slug)) {
    // 차례로 하나씩 지웁니다. 하나가 실패해도 removeStoredImage는 예외를 던지지 않아 나머지를 계속 지웁니다.
    for (const image of work?.images ?? []) await removeStoredImage(image.src);
  }
  finishAdminAction(WORK_TAG, LIST, "deleted", slug);
}
