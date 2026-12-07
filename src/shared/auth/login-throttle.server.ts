// headers: 지금 요청의 헤더를 읽는 Next.js 함수(비동기)
import { headers } from "next/headers";

import { getSupabase } from "@/shared/api/index.server";

import "server-only";

// 로그인 시도 제한: 비밀번호를 마구 넣어 보는 공격(무차별 대입)을 늦춥니다.

/** 이 횟수만큼 틀리면 잠급니다. */
export const MAX_FAILURES = 5;
/** 이 시간(분) 안의 실패만 셉니다. 즉 15분 안에 5번 틀리면 잠깁니다. */
export const WINDOW_MINUTES = 15;

const TABLE = "admin_login_attempts";
/** 하루(ms). 이보다 오래된 기록은 지웁니다. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Supabase를 쓰지 않을 때(개발·테스트·공개 데모)의 실패 기록: "요청한 쪽 → 실패 시각들" */
const memory = new Map<string, number[]>();

/** 요청한 쪽을 구분하는 값을 만듭니다. IP는 저장하지 않고 해시만 씁니다(개인정보 최소화). */
export async function getClientKey() {
  const list = await headers();
  // 프록시를 거치면 x-forwarded-for에 "원래 IP, 프록시1, …"처럼 쉼표로 이어져 옵니다. 맨 앞이 요청한 쪽입니다.
  const ip =
    list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "unknown";
  // SHA-256 해시: 같은 입력은 항상 같은 결과가 나오지만, 결과에서 입력을 되찾을 수는 없습니다.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ark-login:${ip}`));
  // 바이트 하나하나를 두 자리 16진수로 바꿔 이어 붙입니다. 예) 255 → "ff", 5 → "05"
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** 세는 구간이 시작하는 시각(ms) */
const windowStart = (now: number) => now - WINDOW_MINUTES * 60 * 1000;

/** 구간 안에 있는 그쪽의 실패 시각들(메모리 기록) */
const recentInMemory = (key: string, now: number) =>
  (memory.get(key) ?? []).filter((time) => time > windowStart(now));

/** 최근 실패 횟수를 셉니다. now를 매개변수로 받아 테스트에서 시각을 정할 수 있습니다. */
export async function countRecentFailures(key: string, now = Date.now()) {
  const supabase = getSupabase();
  if (!supabase) return recentInMemory(key, now).length;
  // head: true → 행은 받지 않고 개수만 받습니다.
  const { count, error } = await supabase
    .from(TABLE)
    .select("id", { count: "exact", head: true })
    .eq("client_hash", key)
    .gt("created_at", new Date(windowStart(now)).toISOString());
  // 셀 수 없으면 로그인을 통과시키지 않고 오류를 냅니다(안전한 쪽으로 실패).
  if (error) throw new Error(`로그인 기록을 읽지 못했습니다: ${error.message}`);
  return count ?? 0;
}

/** 실패 한 번을 기록합니다. */
export async function recordFailure(key: string, now = Date.now()) {
  const supabase = getSupabase();
  if (!supabase) {
    // 구간을 벗어난 오래된 기록은 버리고, 이번 시각을 더합니다.
    memory.set(key, [...recentInMemory(key, now), now]);
    return;
  }
  await supabase.from(TABLE).insert({ client_hash: key });
}

/** 로그인에 성공하면 그쪽의 실패 기록을 지웁니다. */
export async function clearFailures(key: string) {
  const supabase = getSupabase();
  if (!supabase) {
    memory.delete(key);
    return;
  }
  await supabase.from(TABLE).delete().eq("client_hash", key);
}

/** 하루 지난 기록을 지웁니다. (일시 정지 방지 크론에서 함께 부름) */
export async function pruneLoginAttempts() {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase
    .from(TABLE)
    .delete()
    .lt("created_at", new Date(Date.now() - DAY_MS).toISOString());
}
