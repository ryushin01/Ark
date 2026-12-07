// 폼의 결과 상태를 다루므로 클라이언트 컴포넌트입니다.
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button, Flex, Grid } from "@radix-ui/themes";

import { CONTINENT_LABEL, CONTINENTS, type Pantheon } from "@/entities/pantheon";
import { fieldProps, type FormValues, INITIAL_FORM_STATE, useSubmitLock } from "@/shared/lib";
import {
  ConfirmDeleteButton,
  FormStatus,
  SelectInput,
  TextAreaInput,
  TextInput,
} from "@/shared/ui/admin";

import { deletePantheonAction, savePantheonAction } from "../api/actions";

type PantheonFormProps = {
  /** 고칠 계열. 없으면 새로 만듭니다. */
  pantheon?: Pantheon;
  /** 대표 자료로 고를 수 있는 자료 */
  exhibits: { id: string; title: string }[];
};

/** 계열(또는 빈 값)을 폼의 처음 값으로 바꿉니다. 폼의 값은 모두 글자입니다. */
const toValues = (pantheon?: Pantheon): FormValues => ({
  slug: pantheon?.slug ?? "",
  name: pantheon?.name ?? "",
  nameEn: pantheon?.nameEn ?? "",
  region: pantheon?.region ?? "",
  continent: pantheon?.continent ?? "",
  earliestSource: pantheon?.earliestSource ?? "",
  eraLabel: pantheon?.eraLabel ?? "",
  eraYear: pantheon ? String(pantheon.eraYear) : "",
  summary: pantheon?.summary ?? "",
  description: pantheon?.description.join("\n\n") ?? "",
  coverExhibitId: pantheon?.coverExhibitId ?? "",
});

/** 신화 계열 만들기·고치기 폼. 구조 설명은 admin-figures의 FigureForm에 자세히 적었습니다. */
export function PantheonForm({ pantheon, exhibits }: PantheonFormProps) {
  const [state, action, isPending] = useActionState(
    savePantheonAction.bind(null, pantheon?.slug ?? null),
    INITIAL_FORM_STATE,
  );
  const lock = useSubmitLock(state);
  const field = fieldProps(state, toValues(pantheon));

  return (
    <Flex direction="column" gap="5">
      <FormStatus state={state} />
      <form action={action} onSubmit={lock} noValidate>
        {/* 제출할 때마다 다시 만들어, 돌려받은 값을 기본값으로 다시 채웁니다. */}
        <Flex key={state.submittedAt ?? "initial"} direction="column" gap="4">
          <Grid columns={{ initial: "1", sm: "2" }} gap="4">
            <TextInput {...field("name")} label="이름" required />
            <TextInput {...field("nameEn")} label="영문 이름" required lang="en" />
            {/* 주소 이름은 새로 만들 때만 받습니다. */}
            {!pantheon && (
              <TextInput
                {...field("slug")}
                label="주소 이름"
                required
                autoComplete="off"
                hint="영문 소문자, 숫자, 하이픈(-). 예) celtic → /pantheons/celtic. 만든 뒤에는 바꿀 수 없습니다."
              />
            )}
            <TextInput {...field("region")} label="지역" required />
            <SelectInput
              {...field("continent")}
              label="대륙"
              required
              hint="홈 연대기에서 대륙별로 거를 때 씁니다."
              options={CONTINENTS.map((value) => ({ value, label: CONTINENT_LABEL[value] }))}
            />
            <TextInput {...field("earliestSource")} label="가장 이른 문헌" required />
            <TextInput
              {...field("eraLabel")}
              label="시기 표기"
              required
              hint="화면에 그대로 보입니다. 예) 기원전 8세기경"
            />
            <TextInput
              {...field("eraYear")}
              label="정렬용 연도"
              required
              type="number"
              inputMode="numeric"
              hint="연대기 순서를 정합니다. 기원전은 음수로 적습니다. 예) -800"
            />
          </Grid>
          <SelectInput
            {...field("coverExhibitId")}
            label="대표 자료"
            required
            hint="홈 연대기와 계열 화면 맨 위에 보입니다."
            options={exhibits.map(({ id, title }) => ({ value: id, label: title }))}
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
              {isPending ? "저장하는 중…" : pantheon ? "저장" : "만들기"}
            </Button>
            <Button asChild variant="soft" color="gray" size="3">
              <Link href="/admin/pantheons">취소</Link>
            </Button>
          </Flex>
        </Flex>
      </form>
      {pantheon && (
        <ConfirmDeleteButton
          name={pantheon.name}
          onDelete={deletePantheonAction.bind(null, pantheon.slug)}
        />
      )}
    </Flex>
  );
}
