import { z } from "zod";

import { optionalText, slugField } from "@/shared/lib";

import { RELIC_KINDS } from "./types";

/** 어드민의 그림 고르기에서 "그림 없음"을 뜻하는 값입니다. (Radix Select는 빈 값을 쓸 수 없어 따로 정합니다) */
export const NO_IMAGE = "none";

/** 꼭 채워야 하는 글자 칸의 규칙. 같은 모양이 여러 번 나와 함수로 뺐습니다. */
const requiredText = (message: string) => z.string().trim().min(1, message);

/** 어드민에서 유물을 만들거나 고칠 때의 입력 규칙 */
export const relicInputSchema = z.object({
  slug: slugField("mjolnir"),
  name: requiredText("유물 이름을 입력해 주세요."),
  nameEn: requiredText("영문 이름을 입력해 주세요."),
  kind: z.enum(RELIC_KINDS, "갈래를 골라 주세요."),
  // 체크박스로 여러 명을 고르므로 글자 배열입니다.
  figureSlugs: z.array(z.string()).min(1, "지닌 이나 관련 인물을 하나 이상 골라 주세요."),
  origin: requiredText("어떻게 생겨났는지 입력해 주세요."),
  power: requiredText("지닌 힘을 입력해 주세요."),
  // 비워 둘 수 있고, 비었으면 null이 됩니다.
  price: optionalText(),
  source: requiredText("전하는 문헌을 입력해 주세요."),
  // 비었거나 "그림 없음"을 골랐으면 null로 바꿉니다.
  exhibitId: z
    .string()
    .trim()
    .transform((value) => (value && value !== NO_IMAGE ? value : null)),
  // 글자를 숫자로 바꿔 검사합니다. 위쪽 한도는 DB 정수 컬럼(int4)이 담을 수 있는 가장 큰 값입니다.
  order: z.coerce
    .number({ error: "전시 순서를 숫자로 입력해 주세요." })
    .int("전시 순서는 정수로 입력해 주세요.")
    .min(1, "전시 순서는 1 이상입니다.")
    .max(2_147_483_647, "전시 순서가 너무 큽니다."),
});

export type RelicInput = z.infer<typeof relicInputSchema>;
