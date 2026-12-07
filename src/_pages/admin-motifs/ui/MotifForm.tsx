// 입력 상태와 제출 결과를 다루므로 클라이언트 컴포넌트입니다.
"use client";

// useActionState: 서버 액션을 폼에 잇고, 액션이 돌려준 결과(state)와 "보내는 중" 여부를 알려 주는 훅입니다.
import { useActionState } from "react";
import Link from "next/link";
import { Box, Button, Flex, Grid, Heading } from "@radix-ui/themes";

import { entryField, type Motif, TRADITIONS } from "@/entities/motif";
import { fieldProps, type FormValues, INITIAL_FORM_STATE, useSubmitLock } from "@/shared/lib";
import { ConfirmDeleteButton, FormStatus, TextAreaInput, TextInput } from "@/shared/ui/admin";

import { deleteMotifAction, saveMotifAction } from "../api/actions";

type MotifFormProps = {
  /** 고칠 모티프. 없으면 새로 만듭니다. */
  motif?: Motif;
  /** 새 모티프의 기본 순서(지금 가장 큰 순서 + 1) */
  nextOrder: number;
};

/** 전통별 묶음(<fieldset>)의 테두리. Radix의 색·둥글기 변수를 써서 어드민의 다른 입력 칸과 맞춥니다. */
const FIELDSET_STYLE = {
  border: "1px solid var(--gray-a6)",
  borderRadius: "var(--radius-2)",
  margin: 0,
};

/**
 * 모티프(또는 빈 값)를 폼의 처음 값으로 바꿉니다.
 * 닮은 점·다른 점은 "한 줄에 하나", 나오는 이는 "쉼표로 나눔"으로 풀어 글자 칸에 넣습니다.
 * 전통별 이야기는 칸 이름을 entryField로 만들어(episode_greek …) 객체에 펼쳐 넣습니다.
 */
const toValues = (motif: Motif | undefined, nextOrder: number): FormValues => ({
  slug: motif?.slug ?? "",
  label: motif?.label ?? "",
  archetype: motif?.archetype ?? "",
  common: motif?.common.join("\n") ?? "",
  differences: motif?.differences.join("\n") ?? "",
  order: String(motif?.order ?? nextOrder),
  // Object.fromEntries: [이름, 값] 쌍의 배열을 객체로 바꿉니다.
  ...Object.fromEntries(
    TRADITIONS.flatMap(({ id }) => {
      const entry = motif?.entries.find((item) => item.tradition === id);
      return [
        [entryField(id, "episode"), entry?.episode ?? ""],
        [entryField(id, "summary"), entry?.summary ?? ""],
        [entryField(id, "figures"), entry?.figures.join(", ") ?? ""],
        [entryField(id, "sources"), entry?.sources ?? ""],
      ];
    }),
  ),
});

/**
 * 원형 비교 모티프 만들기·고치기 폼입니다. 구조 설명은 admin-figures의 FigureForm에 자세히 적었습니다.
 * 전통(그리스·북유럽 …)마다 <fieldset>으로 묶어, 화면 낭독기가 "그리스의 이야기, 그룹" 안의 칸이라고 알려 줍니다.
 */
export function MotifForm({ motif, nextOrder }: MotifFormProps) {
  const [state, action, isPending] = useActionState(
    // bind(null, …): 액션의 첫 인자(고칠 모티프의 주소 이름, 새로 만들면 null)를 미리 채워 둡니다.
    saveMotifAction.bind(null, motif?.slug ?? null),
    INITIAL_FORM_STATE,
  );
  // 같은 폼을 두 번 보내지 않게 막는 잠금
  const lock = useSubmitLock(state);
  // field("이름"): 그 칸의 name·기본값·오류를 한꺼번에 돌려줍니다.
  const field = fieldProps(state, toValues(motif, nextOrder));

  return (
    <Flex direction="column" gap="5">
      <FormStatus state={state} />
      <form action={action} onSubmit={lock} noValidate>
        {/* 제출할 때마다 다시 만들어, 돌려받은 값을 기본값으로 다시 채웁니다. */}
        <Flex key={state.submittedAt ?? "initial"} direction="column" gap="5">
          <Grid columns={{ initial: "1", sm: "2" }} gap="4">
            <TextInput {...field("label")} label="모티프 이름" required hint="예) 창세" />
            <TextInput
              {...field("slug")}
              label="주소 이름"
              required
              readOnly={Boolean(motif)}
              autoComplete="off"
              hint={
                motif
                  ? "만든 뒤에는 바꿀 수 없습니다."
                  : "영문 소문자, 숫자, 하이픈(-). 예) creation"
              }
            />
            <TextInput
              {...field("order")}
              label="순서"
              type="number"
              inputMode="numeric"
              required
            />
          </Grid>
          <TextAreaInput
            {...field("archetype")}
            label="공통 원형"
            rows={2}
            required
            hint="여러 전통이 공유하는 틀을 한 문장으로 적습니다."
          />
          <TextAreaInput
            {...field("common")}
            label="닮은 점"
            rows={4}
            required
            hint="한 줄에 하나씩 적습니다."
          />
          <TextAreaInput
            {...field("differences")}
            label="다른 점"
            rows={6}
            required
            hint="한 줄에 하나씩 적습니다."
          />
          {TRADITIONS.map(({ id, label }) => (
            // Box asChild: Radix의 여백 속성(p)을 <fieldset>에 그대로 입힙니다. 테두리는 브라우저 기본(굵은 홈) 대신 옅은 선으로 둡니다.
            <Box key={id} asChild p="4" style={FIELDSET_STYLE}>
              <fieldset>
                <Heading as="h2" size="4" asChild>
                  <legend>{label}의 이야기</legend>
                </Heading>
                <Flex direction="column" gap="4">
                  <TextInput {...field(entryField(id, "episode"))} label="이야기 이름" required />
                  <TextAreaInput
                    {...field(entryField(id, "summary"))}
                    label="줄거리"
                    rows={4}
                    required
                  />
                  <TextInput
                    {...field(entryField(id, "figures"))}
                    label="나오는 이"
                    required
                    hint="쉼표로 나눠 적습니다. 예) 제우스, 데우칼리온"
                  />
                  <TextInput
                    {...field(entryField(id, "sources"))}
                    label="전하는 글"
                    required
                    hint="문헌이나 구송 자료"
                  />
                </Flex>
              </fieldset>
            </Box>
          ))}
          <Flex gap="3" align="center" wrap="wrap">
            <Button type="submit" size="3" disabled={isPending}>
              {isPending ? "저장하는 중…" : motif ? "저장" : "만들기"}
            </Button>
            <Button asChild variant="soft" color="gray" size="3">
              <Link href="/admin/motifs">취소</Link>
            </Button>
          </Flex>
        </Flex>
      </form>
      {motif && (
        <ConfirmDeleteButton
          name={motif.label}
          onDelete={deleteMotifAction.bind(null, motif.slug)}
        />
      )}
    </Flex>
  );
}
