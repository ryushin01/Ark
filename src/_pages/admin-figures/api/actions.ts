// 이 파일의 함수는 모두 서버 액션입니다. 브라우저의 폼이 부르지만 실행은 서버에서 됩니다.
"use server";

import { getExhibitsByFigure } from "@/entities/exhibit/index.server";
import {
  createFigure,
  deleteFigure,
  FIGURE_TAG,
  figureInputSchema,
  updateFigure,
} from "@/entities/figure/index.server";
import { getPantheon } from "@/entities/pantheon/index.server";
import { getWorks } from "@/entities/work/index.server";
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

/** 폼에서 읽을 칸 이름들. 여기 없는 칸은 누가 보내도 무시합니다. */
const FIELDS = [
  "slug",
  "pantheonSlug",
  "kind",
  "grade",
  "name",
  "nameEn",
  "epithet",
  "domains",
  "summary",
  "description",
  "order",
] as const;

/** 저장·삭제 뒤 돌아갈 목록 주소 */
const LIST = "/admin/figures";

/**
 * 신·인물 저장. originalSlug가 있으면 수정, 없으면 새로 만듭니다.
 * 저장하면 공개 화면의 캐시를 바로 갱신하고 목록으로 돌아갑니다.
 *
 * 매개변수가 셋인 이유: 폼(useActionState)은 (이전 결과, 폼 데이터) 두 개만 넘겨줍니다.
 * 맨 앞의 originalSlug는 폼 쪽에서 `saveFigureAction.bind(null, slug)`로 미리 채워 둡니다.
 *
 * 모든 저장 액션은 같은 순서를 따릅니다: 값 읽기 → 권한 → 모양 검사 → 관계 검사 → 저장 → 캐시 갱신과 이동
 */
export async function saveFigureAction(
  originalSlug: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  // 1) 값 읽기. 뒤에서 오류가 나도 입력한 내용을 돌려줄 수 있게 먼저 읽어 둡니다.
  const values = readForm(formData, FIELDS);
  // 2) 권한. 화면에 버튼이 없어도 액션은 직접 부를 수 있으므로 서버에서 반드시 확인합니다.
  const denied = await checkWritePermission();
  if (denied) return withValues(denied, values);

  // 3) 모양 검사. 고칠 때는 폼의 slug 대신 원래 slug를 써서, 누가 값을 바꿔 보내도 다른 신을 건드리지 못하게 합니다.
  const parsed = figureInputSchema.safeParse({ ...values, slug: originalSlug ?? values.slug });
  if (!parsed.success) return withValues(toFieldErrors(parsed.error), values);
  const input = parsed.data;

  // 4) 관계 검사. 고른 계열이 실제로 있는지 봅니다.
  if (!(await getPantheon(input.pantheonSlug))) {
    return fieldError(
      values,
      "없는 신화 계열입니다.",
      "pantheonSlug",
      "신화 계열을 다시 골라 주세요.",
    );
  }

  // 5) 저장
  if (originalSlug) {
    // 고치기: 대상이 없으면(그사이 다른 창에서 지웠으면) null이 옵니다.
    if (!(await updateFigure(originalSlug, input))) {
      return formError(values, "이미 삭제된 신입니다.");
    }
  } else if ((await createFigure(input)) === "duplicate") {
    return duplicateKeyError(values, "같은 주소 이름을 쓰는 신이 이미 있습니다.", input.slug);
  }

  // 6) 캐시를 버리고 목록으로 이동합니다. 이 함수는 돌아오지 않으므로(never) 뒤에 return이 필요 없습니다.
  finishAdminAction(FIGURE_TAG, LIST, "saved", input.slug);
}

/** 신·인물 삭제. 연결된 자료나 작품이 있으면 먼저 정리해야 합니다(가리키는 대상이 사라지지 않게). */
export async function deleteFigureAction(slug: string): Promise<FormState> {
  const denied = await checkWritePermission();
  if (denied) return denied;

  // 이 신을 가리키는 자료와 작품을 동시에 찾습니다.
  const [exhibits, works] = await Promise.all([getExhibitsByFigure(slug), getWorks()]);
  const linkedWorks = works.filter((work) => work.figureSlugs.includes(slug));
  if (exhibits.length > 0 || linkedWorks.length > 0) {
    return {
      status: "error",
      message: `연결된 자료 ${exhibits.length}점, 작품 ${linkedWorks.length}개가 있어 삭제할 수 없습니다. 먼저 연결을 정리해 주세요.`,
    };
  }

  await deleteFigure(slug);
  finishAdminAction(FIGURE_TAG, LIST, "deleted", slug);
}
