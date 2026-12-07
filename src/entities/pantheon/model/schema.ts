import { z } from "zod";

import { slugField, splitParagraphs } from "@/shared/lib";

import { CONTINENTS } from "./types";

/**
 * 어드민에서 계열을 고칠 때의 입력 규칙입니다. slug는 만든 뒤 바꾸지 않으므로 여기에는 없습니다.
 * (규칙을 읽는 법은 figure/model/schema.ts에 자세히 적었습니다.)
 */
export const pantheonInputSchema = z.object({
  name: z.string().trim().min(1, "이름을 입력해 주세요."),
  nameEn: z.string().trim().min(1, "영문 이름을 입력해 주세요."),
  region: z.string().trim().min(1, "지역을 입력해 주세요."),
  continent: z.enum(CONTINENTS, "대륙을 골라 주세요."),
  earliestSource: z.string().trim().min(1, "가장 이른 문헌을 입력해 주세요."),
  eraLabel: z.string().trim().min(1, "시기 표기를 입력해 주세요. 예) 기원전 8세기경"),
  // 글자를 숫자로 바꿔 검사합니다. 음수(기원전)도 받습니다.
  eraYear: z.coerce
    .number({ error: "정렬용 연도를 숫자로 입력해 주세요. 기원전은 음수입니다." })
    .int("정렬용 연도는 정수로 입력해 주세요."),
  summary: z.string().trim().min(1, "한 줄 소개를 입력해 주세요."),
  // 빈 줄로 나눈 문단 배열로 바꾼 뒤 하나 이상인지 검사합니다.
  description: z
    .string()
    .transform(splitParagraphs)
    .pipe(z.array(z.string()).min(1, "소개 문단을 하나 이상 입력해 주세요.")),
  coverExhibitId: z.string().trim().min(1, "대표 자료를 골라 주세요."),
});

export type PantheonInput = z.infer<typeof pantheonInputSchema>;

/** 새 계열을 만들 때는 주소 이름(slug)도 받습니다. extend로 위 규칙에 칸 하나를 더합니다(규칙을 두 번 쓰지 않습니다). */
export const newPantheonInputSchema = pantheonInputSchema.extend({
  slug: slugField("celtic"),
});

export type NewPantheonInput = z.infer<typeof newPantheonInputSchema>;
