// 서버에서만 쓰는 파일이라는 표시입니다. 브라우저 번들이 가져오면 빌드가 실패합니다.
import "server-only";

/**
 * 지금 Supabase 대신 내장 데이터(시드)를 보여 주는 테이블의 이름들입니다.
 * 모듈 최상위의 값이라 서버 프로세스가 살아 있는 동안 요청 사이에 공유됩니다.
 * Set을 쓰는 이유: 같은 이름을 여러 번 넣어도 하나만 남고, 있는지 확인(has)이 빠릅니다.
 */
const fallbackTables = new Set<string>();

/**
 * Supabase를 읽지 못해 내장 데이터로 대신 보여 줬음을 남깁니다.
 * 같은 서버에서 다음에 그 테이블을 읽는 데 성공하면(markLive) 지웁니다.
 */
export function markFallback(table: string, reason: unknown) {
  // 처음 실패했을 때만 서버 로그에 남깁니다. 요청마다 찍으면 로그가 넘칩니다.
  if (!fallbackTables.has(table)) {
    // catch로 잡은 값은 무엇이든 될 수 있어(unknown), Error일 때만 message를 읽습니다.
    const message = reason instanceof Error ? reason.message : String(reason);
    console.warn(
      `[data] ${table}: Supabase를 읽지 못해 내장 데이터로 대신 보여 줍니다. (${message})`,
    );
  }
  fallbackTables.add(table);
}

/** 그 테이블을 다시 Supabase에서 읽었음을 남깁니다. */
export function markLive(table: string) {
  fallbackTables.delete(table);
}

/** 이 테이블을 지금 내장 데이터로 대신 보여 주는 중인지 */
export function isTableFallback(table: string) {
  return fallbackTables.has(table);
}

/** Supabase를 쓰도록 설정했지만 읽지 못해 내장 데이터를 보여 주는 중인지(테이블 하나라도). 화면의 "오프라인 데이터" 안내가 이 값을 봅니다. */
export function isUsingFallbackData() {
  return fallbackTables.size > 0;
}
