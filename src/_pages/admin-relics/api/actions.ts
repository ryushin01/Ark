// 이 파일의 함수는 모두 서버 액션입니다.
"use server";

import { getExhibits } from "@/entities/exhibit/index.server";
import { getFigures } from "@/entities/figure/index.server";
import {
  createRelic,
  deleteRelic,
  getRelic,
  RELIC_TAG,
  relicInputSchema,
  updateRelic,
} from "@/entities/relic/index.server";
import { checkWritePermission } from "@/shared/auth/index.server";
import {
  duplicateKeyError,
  fieldError,
  fieldErrorsState,
  formError,
  type FormState,
  readForm,
  toFieldErrors,
  withValues,
} from "@/shared/lib";
import { finishAdminAction } from "@/shared/lib/index.server";

import { orderLike } from "../model/order";

/** 폼에서 읽을 칸 이름들(값이 하나인 칸) */
const FIELDS = [
  "slug",
  "name",
  "nameEn",
  "kind",
  "origin",
  "power",
  "price",
  "source",
  "exhibitId",
  "order",
] as const;

/** 저장·삭제 뒤 돌아갈 목록 주소 */
const LIST = "/admin/relics";

/**
 * 유물 저장. originalSlug가 있으면 수정, 없으면 새로 만듭니다.
 * (저장 액션의 공통 순서는 admin-figures/api/actions.ts에 자세히 적었습니다.)
 */
export async function saveRelicAction(
  originalSlug: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  // 세 번째 인자: 값이 여러 개인 칸(체크박스). 배열로 읽습니다.
  const values = readForm(formData, FIELDS, ["figureSlugs"]);
  const denied = await checkWritePermission();
  if (denied) return withValues(denied, values);

  const parsed = relicInputSchema.safeParse({ ...values, slug: originalSlug ?? values.slug });
  if (!parsed.success) return withValues(toFieldErrors(parsed.error), values);

  // 관계 검사에 필요한 것을 동시에 읽습니다. 고칠 때는 지금 값도 읽습니다(원래 인물 순서를 알려고).
  const [figures, exhibits, current] = await Promise.all([
    getFigures(),
    getExhibits(),
    originalSlug ? getRelic(originalSlug) : null,
  ]);
  const known = new Set(figures.map((figure) => figure.slug));
  // 실제로 있는 인물만 남기고, 체크박스는 화면 순서대로 실리므로 고칠 때는 원래 순서(첫 번째가 대표 주인)를 지키고
  // 새로 고른 이를 뒤에 붙입니다. 검사 결과(parsed.data)를 고치지 않고 새 객체를 만듭니다.
  const input = {
    ...parsed.data,
    figureSlugs: orderLike(
      parsed.data.figureSlugs.filter((slug) => known.has(slug)),
      current?.figureSlugs ?? [],
    ),
  };
  // 없는 인물을 걸러 내고 나니 아무도 남지 않았으면 오류입니다.
  if (input.figureSlugs.length === 0) {
    return withValues(
      fieldErrorsState({ figureSlugs: ["지닌 이나 관련 인물을 하나 이상 골라 주세요."] }),
      values,
    );
  }
  // 그림을 골랐다면 그 자료가 실제로 있는지 봅니다.
  if (input.exhibitId && !exhibits.some((exhibit) => exhibit.id === input.exhibitId)) {
    return fieldError(
      values,
      "그림으로 쓸 소장 자료를 찾지 못했습니다.",
      "exhibitId",
      "목록에 있는 소장 자료를 고르거나 비워 두세요.",
    );
  }

  if (originalSlug) {
    if (!(await updateRelic(originalSlug, input))) {
      return formError(values, "이미 삭제된 유물입니다.");
    }
  } else if ((await createRelic(input)) === "duplicate") {
    return duplicateKeyError(values, "같은 주소 이름을 쓰는 유물이 이미 있습니다.", input.slug);
  }

  finishAdminAction(RELIC_TAG, LIST, "saved", input.slug);
}

/** 유물 삭제. 다른 데이터가 유물을 가리키지 않으므로 바로 지웁니다. */
export async function deleteRelicAction(slug: string): Promise<FormState> {
  const denied = await checkWritePermission();
  if (denied) return denied;
  await deleteRelic(slug);
  finishAdminAction(RELIC_TAG, LIST, "deleted", slug);
}
