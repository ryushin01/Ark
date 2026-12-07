// 폼의 결과 상태를 다루므로 클라이언트 컴포넌트입니다.
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button, Flex } from "@radix-ui/themes";

import { fieldProps, INITIAL_FORM_STATE, useSubmitLock } from "@/shared/lib";
import { FormStatus, TextAreaInput, TextInput } from "@/shared/ui/admin";

import { saveGenealogyAction } from "../api/actions";

import type { Genealogy } from "@/entities/genealogy";

/** 안내 문구에 넣는 입력 예시 */
const EXAMPLE = `[{ "name": "크로노스", "nameEn": "Cronus", "unions": [{ "partner": { "name": "레아", "nameEn": "Rhea" }, "children": [{ "name": "제우스", "nameEn": "Zeus", "slug": "zeus" }] }] }]`;

/**
 * 계보 고치기 폼입니다. 계보는 나무 구조라 칸으로 나누기 어려워 JSON 글자로 입력합니다.
 * 구조 설명은 admin-figures의 FigureForm에 자세히 적었습니다.
 */
export function GenealogyForm({
  pantheonSlug,
  genealogy,
}: {
  pantheonSlug: string;
  genealogy: Genealogy | null;
}) {
  const [state, action, isPending] = useActionState(
    // 어느 계열의 계보인지를 액션의 첫 인자로 미리 채워 둡니다.
    saveGenealogyAction.bind(null, pantheonSlug),
    INITIAL_FORM_STATE,
  );
  const lock = useSubmitLock(state);
  const field = fieldProps(state, {
    source: genealogy?.source ?? "",
    // 객체를 보기 좋게 들여 쓴(2칸) JSON 글자로 바꿉니다. 계보가 없으면 빈 배열 []
    roots: JSON.stringify(genealogy?.roots ?? [], null, 2),
  });

  return (
    <Flex direction="column" gap="5">
      <FormStatus state={state} />
      <form action={action} onSubmit={lock} noValidate>
        <Flex key={state.submittedAt ?? "initial"} direction="column" gap="4">
          <TextInput
            {...field("source")}
            label="따른 문헌"
            required
            hint="예) 헤시오도스 「신들의 계보」"
          />
          <TextAreaInput
            {...field("roots")}
            label="계보 (JSON)"
            required
            rows={24}
            hint={`사람마다 name, nameEn을 적고, Ark에 있는 신이면 slug를 적습니다. 혼인은 unions에 partner(없으면 null)와 children으로 적습니다. 비워 두려면 []. 예) ${EXAMPLE}`}
          />
          <Flex gap="3" align="center" wrap="wrap">
            <Button type="submit" size="3" disabled={isPending}>
              {isPending ? "저장하는 중…" : "저장"}
            </Button>
            <Button asChild variant="soft" color="gray" size="3">
              <Link href="/admin/genealogies">취소</Link>
            </Button>
          </Flex>
        </Flex>
      </form>
    </Flex>
  );
}
