// 타입만 가져옵니다. zod 본체는 이 파일에 실리지 않습니다.
import type { z } from "zod";

/** 폼에서 보낸 값들: 칸 이름 → 글자, 또는(체크박스처럼 여러 개면) 글자 배열 */
export type FormValues = Record<string, string | string[]>;
type Values = FormValues;

/** Server Action이 폼에 돌려주는 결과입니다. useActionState가 이 값을 받아 화면을 다시 그립니다. */
export type FormState = {
  /** idle: 아직 보내지 않음, error: 실패, success: 성공 */
  status: "idle" | "error" | "success";
  /** 폼 위에 보여 줄 안내 (오류 요약 또는 완료) */
  message?: string;
  /** 칸별 오류 메시지 */
  fieldErrors?: Record<string, string[] | undefined>;
  /** 제출한 값. 오류가 나도 입력한 내용이 사라지지 않게 폼을 다시 채웁니다. */
  values?: Values;
  /** 제출 시각. 폼을 이 값으로 다시 그려(key) 기본값을 새로 적용합니다. */
  submittedAt?: number;
};

/** 아직 아무것도 보내지 않은 처음 상태 */
export const INITIAL_FORM_STATE: FormState = { status: "idle" };

/** 칸별 오류를 폼 오류 상태로 만듭니다. 요약에는 고칠 칸 수를 적습니다. */
export function fieldErrorsState(fieldErrors: Record<string, string[]>): FormState {
  return {
    status: "error",
    message: `입력값을 확인해 주세요. 고칠 칸이 ${Object.keys(fieldErrors).length}개 있습니다.`,
    fieldErrors,
  };
}

/** zod 검사 결과(오류 목록)를 폼 오류 상태로 바꿉니다. */
export function toFieldErrors(error: z.ZodError): FormState {
  const fieldErrors: Record<string, string[]> = {};
  // issue 하나가 오류 하나입니다. path는 어느 칸인지 알려 줍니다. 예) ["slug"]
  for (const issue of error.issues) {
    // 칸 이름이 없으면(폼 전체에 대한 오류) "form"으로 모읍니다.
    const key = String(issue.path[0] ?? "form");
    // `??=`: 그 칸의 배열이 아직 없으면 빈 배열을 만들어 넣고, 거기에 메시지를 더합니다.
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrorsState(fieldErrors);
}

/** 폼 전체에 대한 오류(제출한 값 유지) */
export function formError(values: Values, message: string): FormState {
  return withValues({ status: "error", message }, values);
}

/** 한 칸에 대한 오류(요약과 칸 메시지, 제출한 값 유지) */
export function fieldError(values: Values, message: string, field: string, detail: string) {
  // { [field]: … }: 변수의 값을 키 이름으로 쓰는 "계산된 속성 이름"입니다.
  return withValues({ status: "error", message, fieldErrors: { [field]: [detail] } }, values);
}

/** 주소 이름(slug)이나 id가 이미 쓰이고 있을 때의 오류입니다. 칸 메시지에 고치는 방법을 함께 적습니다. */
export function duplicateKeyError(
  values: Values,
  message: string,
  key: string,
  field: "slug" | "id" = "slug",
) {
  const fix = field === "id" ? "다른 id를 입력해 주세요." : "다른 주소 이름을 입력해 주세요.";
  return fieldError(values, message, field, `'${key}'은(는) 이미 쓰고 있습니다. ${fix}`);
}

/**
 * FormData에서 필요한 칸만 꺼냅니다. 여러 값을 고르는 칸(체크박스)은 listKeys에 적습니다.
 * FormData.get은 글자·파일·null 가운데 하나를 주므로 String()으로 글자로 통일합니다.
 */
export function readForm(
  formData: FormData,
  keys: readonly string[],
  listKeys: readonly string[] = [],
) {
  const values: Values = {};
  // 값이 하나인 칸: 없으면 빈 글자
  for (const key of keys) values[key] = String(formData.get(key) ?? "");
  // 값이 여러 개인 칸: getAll로 모두 꺼냅니다.
  for (const key of listKeys) values[key] = formData.getAll(key).map(String);
  return values;
}

/** 결과에 제출한 값과 제출 시각을 붙입니다. 전개(...)로 원래 객체를 복사하므로 원본은 바뀌지 않습니다. */
export function withValues(state: FormState, values: Values): FormState {
  return { ...state, values, submittedAt: Date.now() };
}

/** 빈 줄을 기준으로 문단을 나눕니다. 문단 안의 줄바꿈은 띄어쓰기 하나로 바꿉니다. */
export function splitParagraphs(value: string) {
  return (
    value
      // 줄바꿈 + (공백만 있는 줄) + 줄바꿈 = 빈 줄
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
      // 빈 문단은 버립니다.
      .filter(Boolean)
  );
}

/** 쉼표로 구분한 목록을 나눕니다. 예) "천둥, 하늘 ,," → ["천둥", "하늘"] */
export function splitList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
