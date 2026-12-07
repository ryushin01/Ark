// 폼의 결과 상태를 다루므로 클라이언트 컴포넌트입니다.
"use client";

// useActionState: 서버 액션의 결과와 진행 상태를 폼에 이어 주는 훅(React 19)
import { useActionState } from "react";
import Link from "next/link";
import { Button, Flex, Grid } from "@radix-ui/themes";

import {
  type Figure,
  FIGURE_KIND_LABEL,
  FIGURE_KINDS,
  MONSTER_GRADE_LABEL,
  MONSTER_GRADES,
} from "@/entities/figure";
import { fieldProps, type FormValues, INITIAL_FORM_STATE, useSubmitLock } from "@/shared/lib";
import {
  ConfirmDeleteButton,
  FormStatus,
  SelectInput,
  TextAreaInput,
  TextInput,
} from "@/shared/ui/admin";

import { deleteFigureAction, saveFigureAction } from "../api/actions";

type FigureFormProps = {
  /** 고칠 신. 없으면 새로 만듭니다. */
  figure?: Figure;
  pantheons: { slug: string; name: string }[];
};

/**
 * 신(또는 빈 값)을 폼의 처음 값으로 바꿉니다. 폼의 값은 모두 글자이므로, 배열은 다시 한 줄 글자로 잇습니다.
 * (저장할 때 zod가 반대로 나눕니다: 쉼표 → 영역 목록, 빈 줄 → 문단 목록)
 */
const toValues = (figure?: Figure): FormValues => ({
  slug: figure?.slug ?? "",
  pantheonSlug: figure?.pantheonSlug ?? "",
  name: figure?.name ?? "",
  nameEn: figure?.nameEn ?? "",
  epithet: figure?.epithet ?? "",
  kind: figure?.kind ?? "god",
  grade: figure?.grade ?? "none",
  domains: figure?.domains.join(", ") ?? "",
  summary: figure?.summary ?? "",
  description: figure?.description.join("\n\n") ?? "",
  order: String(figure?.order ?? 1),
});

/** 신·인물 만들기·고치기 폼 */
export function FigureForm({ figure, pantheons }: FigureFormProps) {
  // state: 액션의 결과, action: <form action>에 꽂을 함수, isPending: 보내는 중인지
  // bind(null, slug): 액션의 첫 인자(원래 slug)를 미리 채운 새 함수를 만듭니다. 새로 만들 때는 null입니다.
  const [state, action, isPending] = useActionState(
    saveFigureAction.bind(null, figure?.slug ?? null),
    INITIAL_FORM_STATE,
  );
  // 두 번 보내지 않게 막는 잠금
  const lock = useSubmitLock(state);
  // 칸마다 name·defaultValue·error를 만들어 주는 함수
  const field = fieldProps(state, toValues(figure));

  return (
    <Flex direction="column" gap="5">
      {/* 저장 결과 안내. 오류면 여기로 초점이 옵니다. */}
      <FormStatus state={state} />
      {/* noValidate: 브라우저의 기본 검사 말풍선을 끄고, 서버가 돌려준 오류를 칸마다 보여 줍니다. */}
      <form action={action} onSubmit={lock} noValidate>
        {/* key가 바뀌면 React가 안쪽을 새로 만듭니다. 제출할 때마다 다시 만들어, 돌려받은 값이 기본값으로 다시 채워지게 합니다.
            (입력 칸은 defaultValue를 처음 만들어질 때 한 번만 읽기 때문입니다) */}
        <Flex key={state.submittedAt ?? "initial"} direction="column" gap="4">
          {/* 좁은 화면은 한 칸, 넓은 화면은 두 칸 */}
          <Grid columns={{ initial: "1", sm: "2" }} gap="4">
            <TextInput {...field("name")} label="이름" required />
            <TextInput {...field("nameEn")} label="영문 이름" required lang="en" />
            <TextInput
              {...field("slug")}
              label="주소 이름"
              required
              // 고칠 때는 읽기 전용입니다(서버에서도 바꾸지 못하게 막습니다).
              readOnly={Boolean(figure)}
              autoComplete="off"
              hint={
                figure
                  ? "만든 뒤에는 바꿀 수 없습니다. 자료와 작품이 이 이름으로 신을 가리킵니다."
                  : "영문 소문자, 숫자, 하이픈(-). 예) hermes → /figures/hermes"
              }
            />
            <SelectInput
              {...field("pantheonSlug")}
              label="신화 계열"
              required
              placeholder="계열을 고르세요"
              options={pantheons.map(({ slug, name }) => ({ value: slug, label: name }))}
            />
            <SelectInput
              {...field("kind")}
              label="분류"
              required
              options={FIGURE_KINDS.map((kind) => ({
                value: kind,
                label: FIGURE_KIND_LABEL[kind],
              }))}
            />
            <SelectInput
              {...field("grade")}
              label="몬스터 등급"
              required
              hint="신수: 신에 육박하는 존재, 영수: 사람에 준하는 사고를 하거나 여러 문화권에서 추앙받는 존재, 몬스터: 그 밖의 하등한 존재"
              options={[
                { value: "none", label: "해당 없음 (몬스터가 아님)" },
                ...MONSTER_GRADES.map((grade) => ({
                  value: grade,
                  label: MONSTER_GRADE_LABEL[grade],
                })),
              ]}
            />
            <TextInput {...field("epithet")} label="별칭" required hint="예) 하늘과 번개의 신" />
            <TextInput
              {...field("order")}
              label="계열 안 순서"
              required
              type="number"
              // 휴대폰에서 숫자 자판을 띄웁니다.
              inputMode="numeric"
              min={1}
              hint="1부터, 작은 수가 먼저 나옵니다."
            />
          </Grid>
          <TextInput
            {...field("domains")}
            label="관장하는 영역"
            required
            hint="쉼표로 구분합니다. 예) 하늘, 번개, 법과 질서"
          />
          <TextInput {...field("summary")} label="한 줄 소개" required />
          <TextAreaInput
            {...field("description")}
            label="소개"
            required
            rows={8}
            hint="문단 사이는 빈 줄로 나눕니다."
          />
          <Flex gap="3" align="center" wrap="wrap">
            <Button type="submit" size="3" disabled={isPending}>
              {isPending ? "저장하는 중…" : figure ? "저장" : "만들기"}
            </Button>
            <Button asChild variant="soft" color="gray" size="3">
              <Link href="/admin/figures">취소</Link>
            </Button>
          </Flex>
        </Flex>
      </form>
      {/* 삭제는 고칠 때만 보입니다. 폼 밖에 두어 저장 폼과 섞이지 않게 합니다. */}
      {figure && (
        <ConfirmDeleteButton
          name={figure.name}
          onDelete={deleteFigureAction.bind(null, figure.slug)}
        />
      )}
    </Flex>
  );
}
