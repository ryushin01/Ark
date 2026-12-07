// Next.js 16의 proxy(예전 이름 middleware)입니다. 요청이 화면에 닿기 "전에" 먼저 실행됩니다.
import { type NextRequest, NextResponse } from "next/server";

import { getSessionSecret, SESSION_COOKIE, verifySessionToken } from "@/shared/auth";

/**
 * /admin 접근 제어. 로그인하지 않았으면 로그인 화면으로 보냅니다.
 * 저장 권한은 Server Action에서 다시 검사합니다. (proxy만으로 보호하지 않습니다)
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // 로그인 화면 자체는 누구나 볼 수 있어야 합니다(막으면 끝없이 되돌아옵니다).
  if (pathname === "/admin/login") return NextResponse.next();

  // 쿠키의 세션 토큰을 확인합니다(서명과 만료).
  const session = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE)?.value,
    getSessionSecret(),
  );
  // 로그인했으면 그대로 통과시킵니다.
  if (session) return NextResponse.next();

  // 아니면 로그인 화면으로 보내되, 보려던 주소를 ?next=에 실어 로그인 뒤 돌아올 수 있게 합니다.
  const loginUrl = new URL("/admin/login", request.url);
  loginUrl.searchParams.set("next", pathname + search);
  return NextResponse.redirect(loginUrl);
}

/** 이 proxy를 실행할 주소. 어드민 주소에만 걸어 공개 사이트의 요청은 건드리지 않습니다. */
export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
