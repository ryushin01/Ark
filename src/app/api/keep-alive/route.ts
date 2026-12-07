import { pingDatabase } from "@/shared/api/index.server";
import { pruneLoginAttempts } from "@/shared/auth/index.server";

/**
 * `/api/keep-alive`의 GET 처리기입니다. 크론(정해진 시각에 도는 작업)이 하루 한 번 부릅니다.
 * - 데이터베이스에 가벼운 조회를 보내 Supabase 무료 프로젝트가 일시 정지되지 않게 합니다.
 * - 하는 김에 하루 지난 로그인 실패 기록을 지웁니다.
 * CRON_SECRET이 설정되어 있으면 Authorization 헤더가 맞는 요청만 받습니다(아무나 부르지 못하게).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  // 비밀값을 설정했는데 헤더가 다르면 401(인증 필요)로 거절합니다.
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const result = await pingDatabase();
  // 데이터베이스에 닿았을 때만 정리합니다.
  if (result.ok) await pruneLoginAttempts();
  // 실패하면 500으로 답해, 크론을 돌리는 쪽이 실패를 알아챌 수 있게 합니다.
  return Response.json(result, { status: result.ok ? 200 : 500 });
}
