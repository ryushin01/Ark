import { Button } from "@radix-ui/themes";

import { logoutAction } from "../api/actions";

/**
 * 로그아웃 버튼입니다.
 * <form action={서버 액션}>으로 만들면 자바스크립트가 없어도 동작하고, 이 컴포넌트는 서버 컴포넌트로 남습니다.
 * (onClick으로 만들면 클라이언트 컴포넌트가 되어야 합니다.)
 */
export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <Button type="submit" variant="ghost" color="gray">
        로그아웃
      </Button>
    </form>
  );
}
