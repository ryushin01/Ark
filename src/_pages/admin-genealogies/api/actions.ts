// 이 파일의 함수는 모두 서버 액션입니다.
"use server";

import { getFigures } from "@/entities/figure/index.server";
import {
  GENEALOGY_TAG,
  genealogyInputSchema,
  saveGenealogy,
  slugsIn,
} from "@/entities/genealogy/index.server";
import { getPantheon } from "@/entities/pantheon/index.server";
import { checkWritePermission } from "@/shared/auth/index.server";
import {
  fieldError,
  formError,
  type FormState,
  readForm,
  toFieldErrors,
  withValues,
} from "@/shared/lib";
import { finishAdminAction } from "@/shared/lib/index.server";

/** 폼에서 읽을 칸 이름들 */
const FIELDS = ["source", "roots"] as const;

/**
 * 계보 저장. 없으면 만들고, 있으면 고칩니다. 계보 속 신 주소는 Ark에 있어야 합니다.
 * (저장 액션의 공통 순서는 admin-figures/api/actions.ts에 자세히 적었습니다.)
 */
export async function saveGenealogyAction(
  pantheonSlug: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = readForm(formData, FIELDS);
  const denied = await checkWritePermission();
  if (denied) return withValues(denied, values);

  if (!(await getPantheon(pantheonSlug))) return formError(values, "없는 신화 계열입니다.");

  // JSON 글자를 풀고 계보의 모양인지 검사합니다.
  const parsed = genealogyInputSchema.safeParse(values);
  if (!parsed.success) return withValues(toFieldErrors(parsed.error), values);

  // 계보에 적힌 주소 이름이 모두 실제 신·인물인지 봅니다(없는 화면으로 가는 링크가 생기지 않게).
  // Set으로 만들어 두면 has로 바로 확인할 수 있습니다.
  const known = new Set((await getFigures()).map((figure) => figure.slug));
  // new Set(…)으로 중복을 없앤 뒤 다시 배열로 펼쳐, 모르는 것만 남깁니다.
  const unknown = [...new Set(slugsIn(parsed.data.roots))].filter((slug) => !known.has(slug));
  if (unknown.length > 0) {
    return fieldError(
      values,
      "Ark에 없는 신·인물 주소가 있습니다.",
      "roots",
      `없는 주소: ${unknown.join(", ")}`,
    );
  }

  await saveGenealogy({ pantheonSlug, ...parsed.data });
  finishAdminAction(GENEALOGY_TAG, "/admin/genealogies", "saved", pantheonSlug);
}
