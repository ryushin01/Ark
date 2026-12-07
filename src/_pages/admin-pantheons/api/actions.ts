// 이 파일의 함수는 모두 서버 액션입니다.
"use server";

import { getExhibit } from "@/entities/exhibit/index.server";
import { getFiguresByPantheon } from "@/entities/figure/index.server";
import {
  createPantheon,
  deletePantheon,
  newPantheonInputSchema,
  PANTHEON_TAG,
  pantheonInputSchema,
  updatePantheon,
} from "@/entities/pantheon/index.server";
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

/** 폼에서 읽을 칸 이름들 */
const FIELDS = [
  "slug",
  "name",
  "nameEn",
  "region",
  "continent",
  "earliestSource",
  "eraLabel",
  "eraYear",
  "summary",
  "description",
  "coverExhibitId",
] as const;

/** 저장·삭제 뒤 돌아갈 목록 주소 */
const LIST = "/admin/pantheons";

/**
 * 신화 계열 저장. originalSlug가 있으면 고치고, 없으면 새로 만듭니다.
 * (저장 액션의 공통 순서는 admin-figures/api/actions.ts에 자세히 적었습니다.)
 */
export async function savePantheonAction(
  originalSlug: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = readForm(formData, FIELDS);
  const denied = await checkWritePermission();
  if (denied) return withValues(denied, values);

  // 고칠 때와 새로 만들 때의 규칙이 다릅니다(새로 만들 때만 slug를 받습니다).
  const parsed = originalSlug
    ? pantheonInputSchema.safeParse(values)
    : newPantheonInputSchema.safeParse(values);
  if (!parsed.success) return withValues(toFieldErrors(parsed.error), values);

  // 고른 대표 자료가 실제로 있는지 봅니다.
  if (!(await getExhibit(parsed.data.coverExhibitId))) {
    return fieldError(
      values,
      "없는 자료입니다.",
      "coverExhibitId",
      "대표 자료를 다시 골라 주세요.",
    );
  }

  if (originalSlug) {
    if (!(await updatePantheon(originalSlug, parsed.data))) {
      return formError(values, "없는 신화 계열입니다.");
    }
    // 여기서 이동하며 함수가 끝납니다(finishAdminAction은 돌아오지 않습니다).
    finishAdminAction(PANTHEON_TAG, LIST, "saved", originalSlug);
  }

  // 여기부터는 새로 만드는 경우입니다. slug가 든 규칙으로 다시 풀어 타입을 확정합니다(위에서 이미 통과한 값이라 실패하지 않습니다).
  const input = newPantheonInputSchema.parse(values);
  if ((await createPantheon(input)) === "duplicate") {
    return duplicateKeyError(values, "같은 주소 이름을 쓰는 계열이 이미 있습니다.", input.slug);
  }
  finishAdminAction(PANTHEON_TAG, LIST, "saved", input.slug);
}

/** 신화 계열 삭제. 속한 신이 있으면 먼저 옮기거나 지워야 합니다. */
export async function deletePantheonAction(slug: string): Promise<FormState> {
  const denied = await checkWritePermission();
  if (denied) return denied;

  const figures = await getFiguresByPantheon(slug);
  if (figures.length > 0) {
    return {
      status: "error",
      message: `이 계열에 신 ${figures.length}명이 있어 삭제할 수 없습니다. 먼저 다른 계열로 옮기거나 지워 주세요.`,
    };
  }

  await deletePantheon(slug);
  finishAdminAction(PANTHEON_TAG, LIST, "deleted", slug);
}
