// 폼의 결과 상태를 다루므로 클라이언트 컴포넌트입니다.
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button, CheckboxGroup, Flex, Grid } from "@radix-ui/themes";

import { NO_IMAGE, type Relic, RELIC_KIND_LABEL, RELIC_KINDS } from "@/entities/relic";
import { fieldProps, type FormValues, INITIAL_FORM_STATE, useSubmitLock } from "@/shared/lib";
import {
  ConfirmDeleteButton,
  FieldGroup,
  FormStatus,
  SelectInput,
  TextAreaInput,
  TextInput,
} from "@/shared/ui/admin";

import { deleteRelicAction, saveRelicAction } from "../api/actions";

type RelicFormProps = {
  /** 고칠 유물. 없으면 새로 만듭니다. */
  relic?: Relic;
  /** 새 유물의 기본 전시 순서(지금 가장 큰 순서 + 1) */
  nextOrder: number;
  figures: { slug: string; name: string }[];
  exhibits: { id: string; title: string }[];
};

/** 유물(또는 빈 값)을 폼의 처음 값으로 바꿉니다. 그림이 없으면 "그림 없음" 값을 골라 둡니다. */
const toValues = (relic: Relic | undefined, nextOrder: number): FormValues => ({
  slug: relic?.slug ?? "",
  name: relic?.name ?? "",
  nameEn: relic?.nameEn ?? "",
  kind: relic?.kind ?? "",
  origin: relic?.origin ?? "",
  power: relic?.power ?? "",
  price: relic?.price ?? "",
  source: relic?.source ?? "",
  exhibitId: relic?.exhibitId ?? NO_IMAGE,
  order: String(relic?.order ?? nextOrder),
  // 체크박스는 값이 여러 개라 배열입니다.
  figureSlugs: relic?.figureSlugs ?? [],
});

/** 신화 속 유물 만들기·고치기 폼. 구조 설명은 admin-figures의 FigureForm에 자세히 적었습니다. */
export function RelicForm({ relic, nextOrder, figures, exhibits }: RelicFormProps) {
  const [state, action, isPending] = useActionState(
    saveRelicAction.bind(null, relic?.slug ?? null),
    INITIAL_FORM_STATE,
  );
  const lock = useSubmitLock(state);
  const initial = toValues(relic, nextOrder);
  const field = fieldProps(state, initial);
  // 체크해 둘 인물들. 한 번 보냈으면 방금 고른 것, 아니면 처음 값입니다. 배열인지 확인해 타입을 좁힙니다.
  const { figureSlugs } = state.values ?? initial;
  const checked = Array.isArray(figureSlugs) ? figureSlugs : [];

  return (
    <Flex direction="column" gap="5">
      <FormStatus state={state} />
      <form action={action} onSubmit={lock} noValidate>
        {/* 제출할 때마다 다시 만들어, 돌려받은 값을 기본값으로 다시 채웁니다. */}
        <Flex key={state.submittedAt ?? "initial"} direction="column" gap="4">
          <Grid columns={{ initial: "1", sm: "2" }} gap="4">
            <TextInput {...field("name")} label="유물 이름" required />
            <TextInput {...field("nameEn")} label="영문 이름" required />
            <TextInput
              {...field("slug")}
              label="주소 이름"
              required
              readOnly={Boolean(relic)}
              autoComplete="off"
              hint={
                relic
                  ? "만든 뒤에는 바꿀 수 없습니다."
                  : "영문 소문자, 숫자, 하이픈(-). 예) mjolnir"
              }
            />
            <SelectInput
              {...field("kind")}
              label="갈래"
              required
              options={RELIC_KINDS.map((kind) => ({ value: kind, label: RELIC_KIND_LABEL[kind] }))}
            />
            <TextInput
              {...field("order")}
              label="전시 순서"
              type="number"
              inputMode="numeric"
              required
            />
            <SelectInput
              {...field("exhibitId")}
              label="그림으로 쓸 소장 자료"
              hint="비워 두면 이름 첫 글자를 새긴 빈 진열장으로 보입니다."
              options={[
                // Radix Select는 빈 값을 쓸 수 없어 "그림 없음"에 따로 정한 값을 씁니다.
                { value: NO_IMAGE, label: "그림 없음" },
                ...exhibits.map((exhibit) => ({ value: exhibit.id, label: exhibit.title })),
              ]}
            />
          </Grid>
          <TextAreaInput
            {...field("origin")}
            label="기원"
            rows={3}
            required
            hint="만든 이와 얻게 된 경위"
          />
          <TextAreaInput {...field("power")} label="힘" rows={3} required />
          <TextAreaInput
            {...field("price")}
            label="대가"
            rows={3}
            hint="이 유물 때문에 치른 대가. 전하지 않으면 비워 둡니다."
          />
          <TextInput {...field("source")} label="전하는 문헌" required />
          <FieldGroup
            legend="지닌 이·관련 인물 (고칠 때는 원래 대표 주인이 그대로 첫 번째에 남습니다)"
            name="figureSlugs"
            error={state.fieldErrors?.figureSlugs?.[0]}
          >
            {/* name을 주면 체크한 값들이 같은 이름으로 여러 번 실려 갑니다(서버에서 getAll로 읽습니다). */}
            <CheckboxGroup.Root name="figureSlugs" defaultValue={checked}>
              <Grid columns={{ initial: "2", sm: "4" }} gap="2">
                {figures.map((figure) => (
                  <CheckboxGroup.Item key={figure.slug} value={figure.slug}>
                    {figure.name}
                  </CheckboxGroup.Item>
                ))}
              </Grid>
            </CheckboxGroup.Root>
          </FieldGroup>
          <Flex gap="3" align="center" wrap="wrap">
            <Button type="submit" size="3" disabled={isPending}>
              {isPending ? "저장하는 중…" : relic ? "저장" : "만들기"}
            </Button>
            <Button asChild variant="soft" color="gray" size="3">
              <Link href="/admin/relics">취소</Link>
            </Button>
          </Flex>
        </Flex>
      </form>
      {relic && (
        <ConfirmDeleteButton
          name={relic.name}
          onDelete={deleteRelicAction.bind(null, relic.slug)}
        />
      )}
    </Flex>
  );
}
