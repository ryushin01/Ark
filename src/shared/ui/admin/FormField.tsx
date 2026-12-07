import { Flex, Text } from "@radix-ui/themes";

import { VisuallyHidden } from "../visually-hidden";

import type { ReactNode } from "react";

type FormFieldProps = {
  /** 입력 요소의 id. label의 htmlFor와 연결합니다. */
  id: string;
  label: string;
  /** 입력 방법 안내 (KWCAG 7.3.2 레이블, 5.3.3 명확한 지시) */
  hint?: string;
  error?: string;
  required?: boolean;
  /**
   * 입력 요소를 그리는 "함수"를 children으로 받습니다(render prop).
   * 이 컴포넌트가 계산한 안내·오류 id와 오류 여부를 넘겨주면, 입력 요소가 aria-describedby·aria-invalid에 꽂습니다.
   */
  children: (describedBy: string | undefined, isInvalid: boolean) => ReactNode;
};

/** 레이블, 안내, 오류 메시지를 입력 요소와 연결하는 칸입니다(Radix Themes). */
export function FormField({ id, label, hint, error, required, children }: FormFieldProps) {
  // 안내·오류가 있을 때만 그 요소의 id를 정합니다. 없으면 undefined라 속성이 붙지 않습니다.
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  // aria-describedby에는 id를 띄어쓰기로 이어 적습니다. 둘 다 없으면 빈 글자 대신 undefined로 둡니다.
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <Flex direction="column" gap="1">
      {/* htmlFor로 입력 요소와 이어 줍니다. 레이블을 눌러도 입력 칸에 초점이 가고, 화면 낭독기가 칸의 이름으로 읽습니다. */}
      <Text as="label" htmlFor={id} size="2" weight="medium">
        {label}
        {required && (
          // 별표는 눈으로 보는 표시일 뿐이라 화면 낭독기에는 숨기고,
          <Text color="red" aria-hidden="true">
            {" "}
            *
          </Text>
        )}
        {/* 대신 "(필수)"라는 말을 화면 낭독기에만 들려줍니다. */}
        {required && <VisuallyHidden> (필수)</VisuallyHidden>}
      </Text>
      {/* 입력 요소를 그립니다. */}
      {children(describedBy, Boolean(error))}
      {hint && (
        <Text id={hintId} size="1" color="gray">
          {hint}
        </Text>
      )}
      {error && (
        // aria-live="polite": 오류가 새로 나타나면 화면 낭독기가 하던 말을 마친 뒤 읽어 줍니다.
        <Text id={errorId} size="2" color="red" aria-live="polite">
          {error}
        </Text>
      )}
    </Flex>
  );
}
