// cookies: 지금 요청의 쿠키를 읽는 Next.js 함수(비동기)
import { cookies } from "next/headers";
// connection: "여기부터는 요청이 와야 알 수 있는 값"이라고 Next.js에 알리는 함수
import { connection } from "next/server";

import { getSessionSecret, SESSION_COOKIE, verifySessionToken } from "./session";

import type { FormState } from "@/shared/lib";

import "server-only";

/** 현재 요청의 어드민 세션을 돌려줍니다. 없거나 잘못되었으면 null입니다. */
export async function getAdminSession() {
  // 만료 확인에 현재 시각을 쓰므로, 빌드할 때 미리 그리지 않고 요청 시점에 계산하게 합니다.
  await connection();
  // 쿠키 저장소에서 세션 쿠키의 값을 꺼냅니다. 없으면 undefined입니다.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // 서명과 만료를 확인합니다.
  return verifySessionToken(token, getSessionSecret());
}

/**
 * 저장 전에 부르는 권한 검사입니다.
 * 어드민 주소는 proxy가 먼저 막지만, Server Action은 주소를 몰라도 직접 부를 수 있는 "공개 엔드포인트"입니다.
 * 그래서 proxy만 믿지 않고 액션마다 다시 확인합니다.
 * 저장할 수 없으면 폼에 보여 줄 오류 상태를, 저장할 수 있으면 null을 돌려줍니다.
 */
export async function checkWritePermission(): Promise<FormState | null> {
  const session = await getAdminSession();
  // 로그인하지 않았거나 세션이 끝났습니다.
  if (!session) return { status: "error", message: "로그인이 끝났습니다. 다시 로그인해 주세요." };
  // 데모 계정은 볼 수만 있습니다.
  if (session.role !== "admin") {
    return {
      status: "error",
      message:
        "데모 계정은 둘러보기만 할 수 있어 저장하지 않았습니다. 관리자 비밀번호로 로그인하면 저장할 수 있습니다.",
    };
  }
  // 저장해도 됩니다.
  return null;
}
