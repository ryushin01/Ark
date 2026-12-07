// 폼의 결과 상태와 주소 값을 읽으므로 클라이언트 컴포넌트입니다.
"use client";

// useActionState: 서버 액션의 "결과"와 "진행 중인지"를 폼에 이어 주는 훅(React 19)
import { useActionState } from "react";
// 지금 주소의 ?이름=값 을 읽는 훅
import { useSearchParams } from "next/navigation";
import { Button, Callout, Flex, Separator, Text, TextField } from "@radix-ui/themes";

import { INITIAL_FORM_STATE, useSubmitLock } from "@/shared/lib";

import { loginAction } from "../api/actions";

/**
 * 어드민 로그인 폼
 * - 관리자: 비밀번호로 로그인하면 저장할 수 있습니다.
 * - 데모: 버튼만 누르면 둘러볼 수 있습니다. 저장은 서버에서 막습니다.
 * 폼이 두 개지만 같은 액션을 쓰고, 숨은 입력 mode의 값으로 어느 쪽인지 구분합니다.
 */
export function LoginForm() {
  // state: 액션이 돌려준 결과, action: 폼의 action에 꽂을 함수, isPending: 보내는 중이면 true
  const [state, action, isPending] = useActionState(loginAction, INITIAL_FORM_STATE);
  // 두 번 보내지 않게 막는 잠금
  const lock = useSubmitLock(state);
  // 비밀번호 칸의 오류(있으면 첫 문장)
  const passwordError = state.fieldErrors?.password?.[0];
  // 로그인 화면으로 오기 전에 보던 어드민 화면. 주소의 값이라 믿을 수 없으므로 서버에서 다시 검사합니다.
  const next = useSearchParams().get("next") ?? "";

  return (
    <Flex direction="column" gap="5">
      {/* 실패 안내. role="alert"라 나타나는 즉시 화면 낭독기가 읽습니다. */}
      {state.status === "error" && state.message && (
        <Callout.Root color="red" role="alert">
          <Callout.Text>{state.message}</Callout.Text>
        </Callout.Root>
      )}

      {/* 비밀번호 로그인 */}
      <form action={action} onSubmit={lock}>
        {/* 화면에는 보이지 않지만 폼과 함께 서버로 가는 값들 */}
        <input type="hidden" name="mode" value="password" />
        <input type="hidden" name="next" value={next} />
        <Flex direction="column" gap="3">
          <Text as="label" htmlFor="admin-password" size="2" weight="medium">
            관리자 비밀번호
          </Text>
          <TextField.Root
            id="admin-password"
            name="password"
            type="password"
            size="3"
            // 비밀번호 관리자가 저장된 비밀번호를 채울 수 있게 합니다.
            autoComplete="current-password"
            // 오류가 있을 때만 "잘못된 값"이라고 알리고, 오류 문장과 이어 줍니다.
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={passwordError ? "admin-password-error" : undefined}
          />
          {passwordError && (
            <Text id="admin-password-error" size="2" color="red">
              {passwordError}
            </Text>
          )}
          <Button type="submit" size="3" disabled={isPending}>
            {isPending ? "확인하는 중…" : "로그인"}
          </Button>
        </Flex>
      </form>

      <Flex align="center" gap="3">
        <Separator size="4" />
        <Text size="2" color="gray" style={{ whiteSpace: "nowrap" }}>
          또는
        </Text>
        <Separator size="4" />
      </Flex>

      {/* 데모 로그인 */}
      <form action={action} onSubmit={lock}>
        <input type="hidden" name="mode" value="demo" />
        <input type="hidden" name="next" value={next} />
        <Flex direction="column" gap="2">
          <Button
            type="submit"
            size="3"
            variant="soft"
            disabled={isPending}
            style={{ width: "100%" }}
          >
            데모 계정으로 둘러보기
          </Button>
          <Text size="2" color="gray">
            데모 계정은 모든 화면을 볼 수 있지만 저장은 할 수 없습니다.
          </Text>
        </Flex>
      </form>
    </Flex>
  );
}
