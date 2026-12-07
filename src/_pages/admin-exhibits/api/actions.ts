// 이 파일의 함수는 모두 서버 액션입니다.
"use server";

import {
  createExhibit,
  deleteExhibit,
  EXHIBIT_TAG,
  exhibitInputSchema,
  getExhibit,
  updateExhibit,
} from "@/entities/exhibit/index.server";
import { getFigure } from "@/entities/figure/index.server";
import { getPantheons } from "@/entities/pantheon/index.server";
import {
  checkImageFile,
  removeStoredImage,
  type StoredImage,
  uploadImage,
} from "@/shared/api/index.server";
import { checkWritePermission } from "@/shared/auth/index.server";
import {
  duplicateKeyError,
  fieldError,
  fieldErrorsState,
  formError,
  type FormState,
  readForm,
  SLUG_PATTERN,
  toFieldErrors,
  withValues,
} from "@/shared/lib";
import { finishAdminAction } from "@/shared/lib/index.server";

/** 폼에서 읽을 글자 칸 이름들(이미지 파일은 따로 읽습니다) */
const FIELDS = [
  "id",
  "figureSlug",
  "title",
  "kind",
  "dateLabel",
  "holder",
  "note",
  "alt",
  "artist",
  "license",
  "licenseUrl",
  "sourceUrl",
] as const;

/** 저장·삭제 뒤 돌아갈 목록 주소 */
const LIST = "/admin/exhibits";

/**
 * 자료 저장. originalId가 있으면 고치고(이미지 파일은 고를 때만 바꿈), 없으면 이미지와 함께 새로 만듭니다.
 *
 * 이 액션이 다른 저장 액션보다 긴 이유는 "파일 저장소"와 "데이터베이스" 두 곳에 쓰기 때문입니다.
 * 둘은 한 번에 묶어 처리할 수 없어(트랜잭션이 없음), 순서를 정하고 중간에 실패하면 앞의 것을 되돌립니다(보상 삭제).
 *   새 그림 올리기 → DB 저장 → (성공했을 때만) 옛 그림 지우기
 */
export async function saveExhibitAction(
  originalId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = readForm(formData, FIELDS);
  const denied = await checkWritePermission();
  if (denied) return withValues(denied, values);

  // 고칠 때는 원래 id를, 새로 만들 때는 입력한 id를 씁니다.
  const id = originalId ?? String(values.id).trim();
  // 파일 칸의 값. 고르지 않으면 크기 0인 빈 파일이 옵니다.
  const upload = formData.get("image");
  // 삼항 연산자로 좁혀 두면, 아래에서 file을 File로 안전하게 쓸 수 있습니다(단언 없이).
  const file = upload instanceof File && upload.size > 0 ? upload : null;
  // zod가 검사하지 않는 칸(id, 이미지)의 오류를 여기에 모읍니다.
  const fieldErrors: Record<string, string[]> = {};

  if (!originalId && !SLUG_PATTERN.test(id)) {
    fieldErrors.id = [
      "자료 id는 영문 소문자, 숫자, 하이픈(-)으로 입력해 주세요. 예) hermes-statue",
    ];
  }
  // 새로 만들 때는 이미지가 꼭 있어야 하고, 고칠 때는 고른 경우에만 검사합니다.
  if (!originalId || file) {
    const problem = checkImageFile(upload);
    if (problem) fieldErrors.image = [problem];
  }

  const parsed = exhibitInputSchema.safeParse(values);
  if (!parsed.success) {
    // 두 가지 오류를 합쳐 한 번에 보여 줍니다. 하나 고치면 또 하나가 나오는 일을 줄입니다.
    const state = toFieldErrors(parsed.error);
    return withValues({ ...state, fieldErrors: { ...fieldErrors, ...state.fieldErrors } }, values);
  }
  if (Object.keys(fieldErrors).length > 0) return withValues(fieldErrorsState(fieldErrors), values);
  // 고른 신이 실제로 있는지
  if (!(await getFigure(parsed.data.figureSlug))) {
    return fieldError(values, "없는 신입니다.", "figureSlug", "신을 다시 골라 주세요.");
  }
  // 그림을 올리기 "전에" 중복을 확인해, 쓸데없이 올렸다가 지우는 일을 피합니다.
  if (!originalId && (await getExhibit(id))) {
    return duplicateKeyError(values, "같은 id의 자료가 이미 있습니다.", id, "id");
  }

  // ── 1단계: 새 그림 올리기 ──
  let image: StoredImage | undefined;
  if (file) {
    // 경로에 시각을 붙여 매번 새 파일로 올립니다. 같은 이름으로 덮어쓰면 이미지 캐시 때문에 옛 그림이 보입니다.
    const uploaded = await uploadImage(file, `exhibits/${id}-${Date.now()}.jpg`);
    if (!uploaded.ok) return fieldError(values, uploaded.message, "image", uploaded.message);
    image = uploaded.image;
  }
  /** DB에 저장하지 못하면 방금 올린 이미지를 지웁니다(보상 삭제). 지우지 못해도 로그만 남깁니다. */
  const discardUpload = async () => {
    if (image) await removeStoredImage(image.src);
  };

  // ── 2단계: DB 저장 ──
  if (originalId) {
    // 옛 그림의 주소를 기억해 둡니다(저장에 성공한 뒤 지우려고).
    const before = await getExhibit(originalId);
    // Awaited<ReturnType<…>>: "그 함수가 돌려주는 Promise가 풀린 값"의 타입을 빌려 옵니다.
    let saved: Awaited<ReturnType<typeof updateExhibit>>;
    try {
      saved = await updateExhibit(originalId, parsed.data, image);
    } catch (error) {
      // 저장이 예외로 실패하면 올린 그림을 지우고, 오류는 그대로 다시 던져 오류 화면으로 보냅니다.
      await discardUpload();
      throw error;
    }
    if (!saved) {
      await discardUpload();
      return formError(values, "이미 삭제된 자료입니다.");
    }
    // ── 3단계: 옛 그림 지우기. DB가 새 그림을 가리키게 된 뒤에만 지웁니다(순서가 바뀌면 그림 없는 자료가 생길 수 있습니다).
    if (image && before && before.image.src !== image.src) {
      await removeStoredImage(before.image.src);
    }
  } else if (image) {
    let created: Awaited<ReturnType<typeof createExhibit>>;
    try {
      created = await createExhibit(id, parsed.data, image);
    } catch (error) {
      await discardUpload();
      throw error;
    }
    // 위에서 중복을 확인했지만, 그사이 다른 사람이 같은 id로 만들었을 수 있습니다.
    if (created === "duplicate") {
      await discardUpload();
      return duplicateKeyError(values, "같은 id의 자료가 이미 있습니다.", id, "id");
    }
  }

  finishAdminAction(EXHIBIT_TAG, LIST, "saved", id);
}

/** 자료 삭제. 계열의 대표 자료로 쓰고 있으면 먼저 바꿔야 합니다. */
export async function deleteExhibitAction(id: string): Promise<FormState> {
  const denied = await checkWritePermission();
  if (denied) return denied;

  const covers = (await getPantheons()).filter((pantheon) => pantheon.coverExhibitId === id);
  if (covers.length > 0) {
    return {
      status: "error",
      message: `${covers.map((pantheon) => pantheon.name).join(", ")}의 대표 자료라서 삭제할 수 없습니다. 먼저 대표 자료를 바꿔 주세요.`,
    };
  }

  // 지우기 전에 그림 주소를 알아 두고, DB에서 지운 뒤 그림 파일을 지웁니다.
  const exhibit = await getExhibit(id);
  await deleteExhibit(id);
  if (exhibit) await removeStoredImage(exhibit.image.src);
  finishAdminAction(EXHIBIT_TAG, LIST, "deleted", id);
}
