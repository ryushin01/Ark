// 이 파일의 함수는 모두 "서버 액션"입니다. 브라우저의 폼이 부르지만 실행은 서버에서 됩니다.
// 서버 액션은 주소를 몰라도 부를 수 있는 공개 엔드포인트와 같으므로, 받은 값은 모두 여기서 다시 검사합니다.
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  type AdminRole,
  createSessionToken,
  getSessionSecret,
  isPasswordCorrect,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
} from "@/shared/auth";
import {
  clearFailures,
  countRecentFailures,
  getClientKey,
  MAX_FAILURES,
  recordFailure,
  WINDOW_MINUTES,
} from "@/shared/auth/index.server";

import type { FormState } from "@/shared/lib";

/**
 * 로그인 뒤 돌아갈 주소를 고릅니다. 어드민 안의 경로만 받습니다.
 * 받은 값을 그대로 쓰면 `?next=https://나쁜사이트`처럼 다른 사이트로 보내는 데 악용될 수 있습니다(오픈 리다이렉트).
 * 정규식: /admin으로 시작하고, 그 뒤에는 정해진 글자(영문·숫자·_ - / ? = & % .)만 올 수 있습니다.
 * ("use server" 파일에서 내보내는 함수는 모두 async여야 해서 async입니다.)
 */
export async function safeNextPath(value: FormDataEntryValue | null) {
  const path = typeof value === "string" ? value : "";
  return /^\/admin(\/[\w\-/?=&%.]*)?$/.test(path) && !path.startsWith("/admin/login")
    ? path
    : "/admin";
}

/** 세션 쿠키를 심습니다. */
async function startSession(role: AdminRole, secret: string) {
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(role, secret), {
    // httpOnly: 자바스크립트로 읽을 수 없게 합니다(XSS로 쿠키를 훔치지 못하게).
    httpOnly: true,
    // lax: 다른 사이트에서 보내는 요청(폼 전송 등)에는 쿠키를 싣지 않습니다(CSRF 완화).
    sameSite: "lax",
    // 운영에서는 https로만 보냅니다.
    secure: process.env.NODE_ENV === "production",
    // 어드민 주소에만 쿠키를 보냅니다.
    path: "/admin",
    maxAge: SESSION_MAX_AGE,
  });
}

/**
 * 관리자 비밀번호 로그인 또는 데모 로그인
 * useActionState가 부르는 액션은 (이전 결과, 폼 데이터)를 받습니다. 이전 결과는 쓰지 않아 이름 앞에 _를 붙였습니다.
 */
export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const secret = getSessionSecret();
  // 서명 키가 없으면(운영에 ADMIN_SESSION_SECRET을 두지 않음) 세션을 만들 수 없습니다.
  if (!secret) {
    return {
      status: "error",
      message: "서버에 ADMIN_SESSION_SECRET이 설정되지 않아 로그인할 수 없습니다.",
    };
  }

  // 데모 로그인: 비밀번호 없이 읽기 전용 세션을 만듭니다.
  if (formData.get("mode") === "demo") {
    await startSession("demo", secret);
    // redirect는 예외를 던져 여기서 함수가 끝납니다.
    redirect(await safeNextPath(formData.get("next")));
  }

  const password = String(formData.get("password") ?? "");
  if (!password) {
    return {
      status: "error",
      message: "비밀번호를 입력해 주세요.",
      fieldErrors: { password: ["비밀번호를 입력해 주세요."] },
    };
  }
  // 무작위 대입을 막기 위해 같은 곳에서 15분 안에 5번 틀리면 잠급니다. (데모 로그인은 제한하지 않음)
  const clientKey = await getClientKey();
  if ((await countRecentFailures(clientKey)) >= MAX_FAILURES) {
    return {
      status: "error",
      message: `비밀번호를 ${MAX_FAILURES}번 틀려 ${WINDOW_MINUTES}분 동안 로그인할 수 없습니다. 잠시 뒤 다시 시도하거나 데모 계정으로 둘러보세요.`,
    };
  }
  if (!(await isPasswordCorrect(password, process.env.ADMIN_PASSWORD, secret))) {
    // 틀린 횟수를 남기고, 남은 기회를 알려 줍니다.
    await recordFailure(clientKey);
    const left = MAX_FAILURES - (await countRecentFailures(clientKey));
    return {
      status: "error",
      message:
        left > 0
          ? `비밀번호가 맞지 않습니다. ${left}번 더 틀리면 ${WINDOW_MINUTES}분 동안 잠깁니다.`
          : `비밀번호를 ${MAX_FAILURES}번 틀려 ${WINDOW_MINUTES}분 동안 로그인할 수 없습니다.`,
      fieldErrors: { password: ["비밀번호가 맞지 않습니다."] },
    };
  }
  // 맞았으면 실패 기록을 지우고 관리자 세션을 만듭니다.
  await clearFailures(clientKey);
  await startSession("admin", secret);
  redirect(await safeNextPath(formData.get("next")));
}

/** 로그아웃: 세션 쿠키를 지우고 로그인 화면으로 보냅니다. 지울 때도 심을 때와 같은 path를 줘야 지워집니다. */
export async function logoutAction() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
  redirect("/admin/login");
}
