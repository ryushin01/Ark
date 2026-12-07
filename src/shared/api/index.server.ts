// shared/api의 공개 API입니다. 모두 서버에서만 쓰므로 파일 이름이 index.server.ts입니다.
// 목록 캐시의 수명 정하기
export { setListCacheLife } from "./cache-life.server";
// 내장 데이터로 대신 보여 주는 중인지
export { isUsingFallbackData } from "./data-source.server";
// 데이터베이스의 json 컬럼 타입
export type { Json } from "./database.types";
// 이미지 올리기·지우기(Supabase Storage)
export {
  checkImageFile,
  removeStoredImage,
  type StoredImage,
  uploadImage,
} from "./image-storage.server";
// 일시 정지를 막는 가벼운 조회
export { pingDatabase } from "./keep-alive.server";
// 엔티티 저장소 만들기(Supabase 또는 메모리 목업)
export {
  createRepository,
  type Repository,
  type TableName,
  type TableRow,
} from "./repository.server";
// DB에서 읽은 행의 값 검사 규칙
export { archiveImageSchema, enumOf } from "./row-schemas.server";
// Supabase 클라이언트
export { getSupabase, isSupabaseEnabled } from "./supabase.server";
