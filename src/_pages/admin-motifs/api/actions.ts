// 이 파일의 함수는 모두 서버 액션입니다.
"use server";

import { entryField, type EntryKey, TRADITIONS } from "@/entities/motif";
import {
  createMotif,
  deleteMotif,
  MOTIF_TAG,
  parseMotifInput,
  updateMotif,
} from "@/entities/motif/index.server";
import { checkWritePermission } from "@/shared/auth/index.server";
import {
  duplicateKeyError,
  fieldErrorsState,
  formError,
  type FormState,
  readForm,
  withValues,
} from "@/shared/lib";
import { finishAdminAction } from "@/shared/lib/index.server";

/** 전통 하나의 이야기에 있는 칸들 */
const ENTRY_KEYS: EntryKey[] = ["episode", "summary", "figures", "sources"];

/** 폼에서 읽을 칸 이름들: 공통 칸과, 전통마다 네 칸(episode_greek, summary_greek …) */
const FIELDS = [
  "slug",
  "label",
  "archetype",
  "common",
  "differences",
  "order",
  ...TRADITIONS.flatMap(({ id }) => ENTRY_KEYS.map((key) => entryField(id, key))),
];

/** 저장·삭제 뒤 돌아갈 목록 주소 */
const LIST = "/admin/motifs";

/**
 * 모티프 저장. originalSlug가 있으면 수정, 없으면 새로 만듭니다.
 * (저장 액션의 공통 순서는 admin-figures/api/actions.ts에 자세히 적었습니다.)
 */
export async function saveMotifAction(
  originalSlug: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = readForm(formData, FIELDS);
  // 1) 쓸 권한이 있는지 (데모 계정은 여기서 막힙니다)
  const denied = await checkWritePermission();
  if (denied) return withValues(denied, values);

  // 2) 입력값 검사. 고칠 때는 주소 이름을 바꿀 수 없으므로 원래 값을 씁니다.
  const parsed = parseMotifInput({ ...values, slug: originalSlug ?? values.slug });
  if (!parsed.ok) return withValues(fieldErrorsState(parsed.fieldErrors), values);

  // 3) 저장
  if (originalSlug) {
    if (!(await updateMotif(originalSlug, parsed.data))) {
      return formError(values, "이미 삭제된 모티프입니다.");
    }
  } else if ((await createMotif(parsed.data)) === "duplicate") {
    return duplicateKeyError(
      values,
      "같은 주소 이름을 쓰는 모티프가 이미 있습니다.",
      parsed.data.slug,
    );
  }

  // 4) 캐시를 비우고 목록으로 돌아갑니다. 원형 비교 화면(/archetypes)에도 바로 반영됩니다.
  finishAdminAction(MOTIF_TAG, LIST, "saved", parsed.data.slug);
}

/** 모티프 삭제. 다른 데이터가 모티프를 가리키지 않으므로 바로 지웁니다. */
export async function deleteMotifAction(slug: string): Promise<FormState> {
  const denied = await checkWritePermission();
  if (denied) return denied;
  await deleteMotif(slug);
  finishAdminAction(MOTIF_TAG, LIST, "deleted", slug);
}
