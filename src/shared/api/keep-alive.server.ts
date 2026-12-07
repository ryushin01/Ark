import { getSupabase } from "./supabase.server";

import "server-only";

/**
 * 데이터베이스에 가벼운 조회를 한 번 보냅니다.
 * Supabase 무료 프로젝트는 7일 동안 요청이 없으면 일시 정지됩니다. 크론(정해진 시각에 도는 작업)이
 * 하루 한 번 `/api/keep-alive`를 부르고, 그 경로가 이 함수를 불러 프로젝트를 깨워 둡니다.
 */
export async function pingDatabase(): Promise<{ ok: boolean; message: string }> {
  const supabase = getSupabase();
  // Supabase를 연결하지 않은 배포(공개 데모)에서는 할 일이 없습니다.
  if (!supabase) return { ok: true, message: "Supabase를 쓰지 않습니다 (목업 저장소)." };
  // head: true → 행은 받지 않고 개수만 받습니다. 가장 가벼운 조회입니다.
  const { error, count } = await supabase
    .from("pantheons")
    .select("slug", { count: "exact", head: true });
  // supabase-js는 실패해도 예외를 던지지 않고 error에 담아 줍니다.
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: `pantheons ${count}` };
}
