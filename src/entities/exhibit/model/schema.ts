import { z } from "zod";

import { optionalText } from "@/shared/lib";

import { EXHIBIT_KINDS } from "./types";

/**
 * 어드민에서 자료 정보를 만들거나 고칠 때의 입력 규칙입니다.
 * 이미지 파일은 여기서 검사하지 않고, 폼의 파일 칸으로 따로 받습니다(Server Action이 Storage에 올림).
 */
export const exhibitInputSchema = z.object({
  figureSlug: z.string().trim().min(1, "어느 신의 자료인지 골라 주세요."),
  title: z.string().trim().min(1, "자료 이름을 입력해 주세요."),
  kind: z.enum(EXHIBIT_KINDS, "분류를 골라 주세요."),
  // optionalText: 비워 둘 수 있고, 비었으면 null이 됩니다.
  dateLabel: optionalText(),
  holder: optionalText(),
  note: optionalText(),
  // 대체 텍스트는 화면 낭독기 사용자가 그림 대신 듣는 설명이라 너무 짧으면 받지 않습니다.
  alt: z
    .string()
    .trim()
    .min(5, "대체 텍스트는 이미지가 무엇을 보여 주는지 5자 이상으로 설명해 주세요."),
  artist: optionalText(),
  license: z.string().trim().min(1, "라이선스를 입력해 주세요. 예) Public domain, CC BY 4.0"),
  // z.url(): 주소 모양인지 검사합니다.
  sourceUrl: z.url("원본 주소를 https://로 시작하는 주소로 입력해 주세요."),
  // 비워 둘 수 있되(null), 적었다면 주소 모양이어야 합니다. 앞 규칙의 결과를 pipe로 다음 규칙에 넘깁니다.
  licenseUrl: optionalText().pipe(
    z.url("라이선스 주소를 https://로 시작하는 주소로 입력해 주세요.").nullable(),
  ),
});

export type ExhibitInput = z.infer<typeof exhibitInputSchema>;
