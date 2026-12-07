// 초점을 옮겨야 하므로 클라이언트 컴포넌트입니다.
"use client";

import { useEffect, useRef } from "react";
import { Callout } from "@radix-ui/themes";

import type { FormState } from "@/shared/lib";

/**
 * 저장 결과 안내입니다. 오류가 나면 안내로 초점을 옮겨, 화면 낭독기 사용자도 바로 알 수 있게 합니다. (KWCAG 7.3.1 오류 정정)
 */
export function FormStatus({ state }: { state: FormState }) {
  // 안내 상자 요소를 가리키는 상자
  const ref = useRef<HTMLDivElement>(null);

  // 초점 이동은 "화면이 그려진 뒤"에 해야 하므로(요소가 있어야 함) effect에서 합니다.
  useEffect(() => {
    if (state.status === "error") ref.current?.focus();
    // state는 액션이 끝날 때마다 새 객체로 오므로, 같은 오류가 다시 나도 초점을 다시 옮깁니다.
  }, [state]);

  // 아직 보내지 않았거나 보여 줄 말이 없으면 그리지 않습니다.
  if (state.status === "idle" || !state.message) return null;
  // 오류인지 한 번만 판단해 색과 역할에 함께 씁니다.
  const isError = state.status === "error";
  return (
    <Callout.Root
      // React 19에서는 함수 컴포넌트도 ref를 평범한 속성으로 받습니다(forwardRef가 필요 없습니다).
      ref={ref}
      // -1: Tab 순서에는 없지만 코드로는 초점을 줄 수 있습니다.
      tabIndex={-1}
      color={isError ? "red" : "green"}
      // alert는 하던 말을 끊고 바로, status는 차례를 기다려 읽습니다.
      role={isError ? "alert" : "status"}
    >
      <Callout.Text>{state.message}</Callout.Text>
    </Callout.Root>
  );
}
