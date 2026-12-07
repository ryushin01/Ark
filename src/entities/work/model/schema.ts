import { z } from "zod";

import { optionalText, slugField } from "@/shared/lib";

import { WORK_MEDIUMS } from "./types";

/** 어드민에서 작품을 만들거나 고칠 때의 입력 규칙 */
export const workInputSchema = z.object({
  slug: slugField("final-fantasy"),
  title: z.string().trim().min(1, "작품 이름을 입력해 주세요."),
  titleOriginal: z.string().trim().min(1, "원제를 입력해 주세요."),
  medium: z.enum(WORK_MEDIUMS, "분류를 골라 주세요."),
  // 연도는 비워 둘 수 있습니다. z.coerce.number()는 빈 글자를 0으로 바꿔 버리므로 쓰지 않고,
  // 직접 "비었으면 null, 아니면 숫자"로 바꾼 뒤(transform) 그 결과를 검사합니다(pipe).
  year: z
    .string()
    .trim()
    .transform((value) => (value ? Number(value) : null))
    .pipe(
      z
        // 숫자가 아닌 글자는 Number()가 NaN으로 만들고, 여기서 걸립니다.
        .number({ error: "발표 연도를 숫자로 입력해 주세요." })
        .int("발표 연도는 정수로 입력해 주세요.")
        .min(1900, "발표 연도를 확인해 주세요.")
        .max(2100, "발표 연도를 확인해 주세요.")
        .nullable(),
    ),
  creator: optionalText(),
  summary: optionalText(),
  // 체크박스로 고른 신·인물들. 하나도 고르지 않아도 됩니다.
  figureSlugs: z.array(z.string()),
  status: z.enum(["draft", "published"], "공개 여부를 골라 주세요."),
});

export type WorkInput = z.infer<typeof workInputSchema>;
