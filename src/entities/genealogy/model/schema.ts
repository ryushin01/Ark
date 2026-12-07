import { z } from "zod";

import { SLUG_PATTERN } from "@/shared/lib";

import type { GenealogyNode, GenealogyUnion } from "./types";

// 계보는 사람 안에 혼인이, 혼인 안에 다시 사람이 들어가는 재귀 구조입니다.
// 두 규칙이 서로를 가리키므로 z.lazy로 "나중에 필요할 때 읽어라"라고 감쌉니다.
// (감싸지 않으면 nodeSchema를 만드는 순간 아직 없는 unionSchema를 읽어 오류가 납니다.)
// 재귀 스키마는 타입을 스스로 추론하지 못해 `z.ZodType<…>`으로 직접 알려 줍니다.

/** 사람 하나의 규칙. strictObject: 정해진 칸 말고 다른 칸이 있으면 오류로 봅니다(오타를 잡아 줍니다). */
const nodeSchema: z.ZodType<GenealogyNode> = z.lazy(() =>
  z.strictObject({
    name: z.string().trim().min(1, "이름(name)이 비어 있습니다."),
    nameEn: z.string().trim().min(1, "영문 이름(nameEn)이 비어 있습니다."),
    slug: z
      .string()
      .regex(SLUG_PATTERN, "주소(slug)는 영문 소문자, 숫자, 하이픈만 씁니다.")
      .optional(),
    note: z.string().trim().min(1).optional(),
    unions: z.array(unionSchema).optional(),
  }),
);

/** 혼인 하나의 규칙 */
const unionSchema: z.ZodType<GenealogyUnion> = z.lazy(() =>
  z.strictObject({
    partner: nodeSchema.nullable(),
    children: z.array(nodeSchema),
    note: z.string().trim().min(1).optional(),
  }),
);

/** 계보 전체(맨 위 세대의 목록)의 규칙. 어드민 입력과 DB에서 읽은 값(jsonb)을 같은 규칙으로 검사합니다. */
export const genealogyNodesSchema = z.array(nodeSchema);

/**
 * JSON 글을 읽어 계보 사람 목록으로 바꿉니다. 형식이 틀리면 어디가 틀렸는지 알려 줍니다.
 * transform의 두 번째 인자(context)로 오류를 직접 더할 수 있습니다. 그때는 z.NEVER를 돌려줘 "값 없음"을 표시합니다.
 */
const rootsSchema = z.string().transform((text, context) => {
  let value: unknown;
  // 1단계: 글자가 JSON인지
  try {
    value = JSON.parse(text);
  } catch (error) {
    // JSON.parse는 실패하면 SyntaxError(Error의 한 종류)를 던집니다. 혹시 다른 값이면 글자로 바꿔 보여 줍니다.
    const reason = error instanceof Error ? error.message : String(error);
    context.addIssue({ code: "custom", message: `JSON 형식이 올바르지 않습니다. (${reason})` });
    return z.NEVER;
  }
  // 2단계: JSON의 모양이 계보인지. safeParse는 예외를 던지지 않고 결과 객체를 돌려줍니다.
  const parsed = genealogyNodesSchema.safeParse(value);
  if (!parsed.success) {
    // 오류가 여러 개여도 첫 번째만 알려 줍니다. 하나씩 고쳐 나가는 편이 읽기 쉽습니다.
    const [issue] = parsed.error.issues;
    context.addIssue({
      code: "custom",
      // path는 틀린 자리입니다. 예) [0, "unions", 1, "children", 0, "name"] → "0 › unions › 1 › children › 0 › name"
      message: `${issue?.path.join(" › ") || "맨 위"}: ${issue?.message ?? "형식이 다릅니다."}`,
    });
    return z.NEVER;
  }
  return parsed.data;
});

/** 어드민에서 계보를 고칠 때의 입력 규칙 */
export const genealogyInputSchema = z.object({
  source: z.string().trim().min(1, "따른 문헌을 입력해 주세요."),
  roots: rootsSchema,
});

export type GenealogyInput = z.infer<typeof genealogyInputSchema>;

/**
 * 계보에 나오는 신·인물의 주소 이름을 모두 모읍니다(저장 전에 "없는 신을 가리키지 않는지" 확인하는 데 씁니다).
 * flatMap: 항목마다 배열을 만들고 한 겹으로 펼쳐 줍니다. 자식들에 대해 자기 자신을 다시 부릅니다.
 */
export function slugsIn(nodes: GenealogyNode[]): string[] {
  return nodes.flatMap((node) => [
    // 이 사람의 주소 이름(있으면)
    ...(node.slug ? [node.slug] : []),
    // 이 사람의 혼인마다 배우자와 자식들을 모아, 그들에 대해 다시 모읍니다.
    ...slugsIn(
      (node.unions ?? []).flatMap((union) => [
        ...(union.partner ? [union.partner] : []),
        ...union.children,
      ]),
    ),
  ]);
}
