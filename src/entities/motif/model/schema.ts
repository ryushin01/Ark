import { z } from "zod";

import { slugField, splitList } from "@/shared/lib";

import { entryField } from "./fields";
import { type Motif, type TraditionEntry, type TraditionId, TRADITIONS } from "./types";

/**
 * 모티프의 검사 규칙: 어드민 폼의 입력과 DB에서 읽은 값(jsonb)을 검사합니다.
 * 이 파일은 zod를 가져오므로 서버 진입점(index.server.ts)에서만 내보냅니다. 폼(브라우저)이 쓰는 칸 이름
 * 도우미(entryField)는 zod가 없는 fields.ts에 따로 두었습니다.
 */

/** 꼭 채워야 하는 글자 칸의 규칙 */
const requiredText = (message: string) => z.string().trim().min(1, message);

/** 여러 줄 글자를 "한 줄에 하나"로 나눠 배열로 바꾸는 규칙. 빈 줄은 버리고, 하나도 없으면 오류입니다. */
const lines = (message: string) =>
  z
    .string()
    .transform((text) =>
      text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    )
    // pipe: 앞 단계의 결과(배열)를 다음 규칙에 넘겨 이어서 검사합니다.
    .pipe(z.array(z.string()).min(1, message));

/** 전통에 딸리지 않은 칸들(이름·원형·닮은 점·다른 점·순서)의 규칙 */
const baseSchema = z.object({
  slug: slugField("creation"),
  label: requiredText("모티프 이름을 입력해 주세요."),
  archetype: requiredText("공통 원형을 한 줄로 입력해 주세요."),
  common: lines("닮은 점을 한 줄에 하나씩, 하나 이상 입력해 주세요."),
  differences: lines("다른 점을 한 줄에 하나씩, 하나 이상 입력해 주세요."),
  // 글자를 숫자로 바꿔 검사합니다. 위쪽 한도는 DB 정수 컬럼(int4)이 담을 수 있는 가장 큰 값입니다.
  order: z.coerce
    .number({ error: "순서를 숫자로 입력해 주세요." })
    .int("순서는 정수로 입력해 주세요.")
    .min(1, "순서는 1 이상입니다.")
    .max(2_147_483_647, "순서가 너무 큽니다."),
});

/** 전통 하나의 이야기(폼 입력)의 규칙. 나오는 이는 쉼표로 나눠 배열로 바꿉니다. */
const entryInputSchema = z.object({
  episode: requiredText("이야기 이름을 입력해 주세요."),
  summary: requiredText("줄거리를 입력해 주세요."),
  figures: z
    .string()
    .transform(splitList)
    .pipe(z.array(z.string()).min(1, "나오는 이를 쉼표로 나눠 하나 이상 입력해 주세요.")),
  sources: requiredText("전하는 글을 입력해 주세요."),
});

/** 검사를 통과한 모티프 입력. 저장하는 모양(Motif)과 같습니다. */
export type MotifInput = Motif;

/** 검사 결과: 통과하면 저장할 값, 아니면 칸 이름별 오류 메시지 */
export type MotifParseResult =
  { ok: true; data: MotifInput } | { ok: false; fieldErrors: Record<string, string[]> };

/**
 * 폼에서 온 값(칸 이름 → 글자)을 검사해 모티프로 바꿉니다.
 * 전통별 칸은 이름이 "episode_greek"처럼 만들어지므로, 전통마다 따로 검사한 뒤 오류의 칸 이름을 다시 붙입니다.
 * 모든 전통의 이야기를 채워야 합니다(비교 화면에서 빈 칸이 생기지 않게).
 */
export function parseMotifInput(values: Record<string, unknown>): MotifParseResult {
  const fieldErrors: Record<string, string[]> = {};
  /** zod 오류들을 칸 이름별로 모읍니다. rename으로 칸 이름을 바꿔 넣을 수 있습니다. */
  const collect = (error: z.ZodError, rename = (key: string) => key) => {
    for (const issue of error.issues) {
      (fieldErrors[rename(String(issue.path[0] ?? "form"))] ??= []).push(issue.message);
    }
  };

  const base = baseSchema.safeParse(values);
  if (!base.success) collect(base.error);

  const entries: TraditionEntry[] = [];
  for (const { id } of TRADITIONS) {
    const parsed = entryInputSchema.safeParse({
      episode: values[entryField(id, "episode")],
      summary: values[entryField(id, "summary")],
      figures: values[entryField(id, "figures")],
      sources: values[entryField(id, "sources")],
    });
    if (parsed.success) entries.push({ tradition: id, ...parsed.data });
    // 오류의 칸 이름(episode)을 폼의 칸 이름(episode_greek)으로 바꿔 모읍니다.
    else collect(parsed.error, (key) => `${key}_${id}`);
  }

  // base.success를 여기서 다시 확인해야 TypeScript가 base.data를 쓸 수 있다고 알아봅니다.
  if (!base.success || Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
  return { ok: true, data: { ...base.data, entries } };
}

/** DB의 jsonb에서 읽은 글자 목록(닮은 점·다른 점)의 규칙 */
export const textListSchema = z.array(z.string());

/** 전통 이름표의 규칙. TRADITIONS에서 뽑아 만들어, 전통을 더하면 규칙도 따라옵니다. */
const traditionSchema = z.custom<TraditionId>(
  (value) => typeof value === "string" && TRADITIONS.some((tradition) => tradition.id === value),
);

/** DB의 jsonb에서 읽은 전통별 이야기 목록의 규칙 */
export const entriesSchema: z.ZodType<TraditionEntry[]> = z.array(
  z.object({
    tradition: traditionSchema,
    episode: z.string(),
    summary: z.string(),
    figures: z.array(z.string()),
    sources: z.string(),
  }),
);
