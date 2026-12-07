// 훅이라 클라이언트 모듈입니다.
"use client";

// FormEvent: onSubmit 처리기가 받는 이벤트의 타입입니다.
import { type FormEvent, useEffect, useRef } from "react";

import type { FormState } from "./form-state";

/**
 * 폼을 두 번 보내지 않게 막는 잠금입니다. `<form action={action} onSubmit={lock}>`처럼 씁니다.
 * - useActionState의 `isPending`은 "다음 렌더"에야 true가 됩니다. 아주 빠른 연속 클릭은 그 전에 일어나므로 막지 못합니다.
 *   그래서 보내는 순간 `useRef`로 즉시 잠급니다(ref는 바꾸는 즉시 반영되고 다시 그리지 않습니다).
 *   잠겨 있으면 submit 이벤트의 기본 동작을 막고, React는 그 제출의 액션을 부르지 않습니다.
 * - 저장에 성공하면 화면을 떠나는 폼은 실패했을 때만 풉니다.
 *   같은 화면에 머무는 폼(이미지 추가 등)은 `releaseOnSuccess`로 성공해도 풉니다.
 */
export function useSubmitLock(
  state: FormState,
  { releaseOnSuccess = false }: { releaseOnSuccess?: boolean } = {},
) {
  // 잠겼는지. 화면에 보이는 값이 아니므로 state가 아니라 ref에 둡니다.
  const locked = useRef(false);

  // 액션이 끝나 새 상태가 오면(오류, 또는 머무는 폼의 성공) 다시 보낼 수 있게 풉니다.
  useEffect(() => {
    if (state.status === "error" || (releaseOnSuccess && state.status === "success")) {
      locked.current = false;
    }
    // state는 액션이 끝날 때마다 새 객체로 오므로, 같은 오류가 두 번 나도 이 effect가 다시 돕니다.
  }, [state, releaseOnSuccess]);

  // 폼의 onSubmit에 꽂을 함수를 돌려줍니다.
  return (event: FormEvent<HTMLFormElement>) => {
    // 이미 보내는 중이면 이번 제출을 막습니다.
    if (locked.current) {
      event.preventDefault();
      return;
    }
    // 처음 보내는 것이면 잠그고 그대로 진행시킵니다.
    locked.current = true;
  };
}
