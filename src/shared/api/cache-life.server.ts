// cacheLife: "use cache"로 캐시한 결과를 얼마나 오래 둘지 정하는 Next.js 함수입니다.
import { cacheLife } from "next/cache";

import type { Repository } from "./repository.server";

import "server-only";

/**
 * 목록 캐시의 수명을 정합니다. 반드시 `"use cache"` 함수 "안에서" 저장소를 읽은 뒤에 부릅니다.
 * - 평소: 몇 시간. 어드민에서 저장하면 이름표(cacheTag)로 바로 버리므로 길게 잡아도 됩니다.
 * - Supabase를 읽지 못해 내장 데이터로 대신했을 때: 몇 분. 다시 연결되면 곧 실제 데이터로 돌아가게 합니다.
 * 매개변수 타입을 `Pick<…, "servingFallback">`으로 좁혀, 이 함수가 저장소의 그 기능 하나만 쓴다는 것을 드러냅니다.
 */
export function setListCacheLife(repository: Pick<Repository<unknown>, "servingFallback">) {
  // Cloudflare 배포(OpenNext 정적 자산 캐시)는 읽기 전용이라 시간 기반 재생성을 못 합니다. 수명이 다하면 요청 때 다시 만들려다
  // 쓰지 못하고 멈춰 홈이 500(1101)이 됐습니다(2026-12-15, 배포 약 하루 뒤). 그래서 Cloudflare 빌드에서는 "max"로 두어 배포 때 만든 결과를 계속 씁니다.
  if (process.env.STATIC_CACHE_ONLY === "1") {
    cacheLife("max");
    return;
  }
  // cacheLife는 정해진 이름("minutes", "hours" 등)을 글자 그대로 받아야 해서, 삼항 연산자로 합치지 않고 나눠 부릅니다.
  if (repository.servingFallback()) cacheLife("minutes");
  else cacheLife("hours");
}
