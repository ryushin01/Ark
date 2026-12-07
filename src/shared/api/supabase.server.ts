// createClient: Supabase에 접속하는 클라이언트를 만드는 함수
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
// fetch를 감싼 작은 HTTP 클라이언트
import ky from "ky";

// `pnpm db:types`가 데이터베이스 구조를 읽어 만들어 준 타입입니다. 테이블·컬럼 이름 오타를 타입이 잡아 줍니다.
import type { Database } from "./database.types";

import "server-only";

/** Supabase가 이 시간(ms) 안에 응답하지 않으면 요청을 끊습니다. 읽기는 내장 데이터로 대신합니다(repository.server.ts). */
const REQUEST_TIMEOUT_MS = 5000;

/**
 * Supabase 요청용 ky 인스턴스입니다.
 * - throwHttpErrors: false → supabase-js가 응답을 그대로 받아 오류 상태도 스스로 해석하므로 예외를 던지지 않습니다.
 * - retry: 0 → 다시 시도하지 않습니다. 느린 서버를 오래 기다리느니 빨리 내장 데이터로 넘어갑니다.
 */
const http = ky.create({ timeout: REQUEST_TIMEOUT_MS, throwHttpErrors: false, retry: 0 });

/**
 * 시간 제한을 붙인 fetch 호환 함수입니다(`typeof fetch`: fetch와 똑같은 모양의 함수라는 뜻).
 * ky의 timeout은 "응답 머리"를 기다리는 시간만 잽니다. 본문을 읽는 동안에도 같은 제한이 걸리도록 중단 신호를 함께 넘깁니다.
 */
const fetchWithTimeout: typeof fetch = (input, init) => {
  // 정해진 시간이 지나면 저절로 "중단"을 알리는 신호
  const deadline = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  // 호출한 쪽이 넘긴 신호가 있으면, 둘 중 하나라도 울리면 중단되게 합칩니다.
  const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
  return http(input, { ...init, signal });
};

/**
 * 한 번 만든 클라이언트를 담아 둡니다. 세 가지 상태를 구분합니다.
 * - undefined: 아직 만들어 보지 않음
 * - null: 만들어 봤는데 환경 변수가 없어 쓰지 않기로 함
 * - 객체: 만들어 둔 클라이언트
 */
let client: SupabaseClient<Database> | null | undefined;

/**
 * 서버 전용 Supabase 클라이언트를 돌려줍니다(secret key, RLS를 거치지 않음).
 * SUPABASE_URL과 SUPABASE_SECRET_KEY가 없으면 null이고, 저장소는 메모리 목업을 씁니다.
 * 쓰기 권한은 이 클라이언트를 부르기 전에 앱의 어드민 세션에서 확인합니다.
 */
export function getSupabase() {
  // 이미 판단했으면 그 결과를 그대로 씁니다(요청마다 새로 만들지 않습니다).
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  client =
    url && key
      ? createClient<Database>(url, key, {
          // 서버에서는 로그인 세션을 저장할 필요가 없습니다.
          auth: { persistSession: false },
          // 모든 요청이 시간 제한이 붙은 fetch를 거치게 합니다.
          global: { fetch: fetchWithTimeout },
        })
      : null;
  return client;
}

/** Supabase를 연결했는지(환경 변수가 있는지) */
export function isSupabaseEnabled() {
  return getSupabase() !== null;
}
