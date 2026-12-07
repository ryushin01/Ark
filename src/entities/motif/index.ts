// motif(원형 비교의 모티프) 엔티티의 공개 API 가운데 브라우저에서도 쓸 수 있는 것입니다.
// 어드민 폼의 전통별 칸 이름 (zod가 없는 파일이라 브라우저 묶음이 가볍습니다)
export { entryField, type EntryKey } from "./model/fields";
// 입력값의 타입. 입력 규칙 자체는 서버 액션만 쓰므로 index.server.ts에서만 내보냅니다.
export type { MotifInput } from "./model/schema";
// 모티프·전통의 타입과 전통 목록
export {
  type Motif,
  type Tradition,
  TRADITION_IDS,
  type TraditionEntry,
  type TraditionId,
  TRADITIONS,
} from "./model/types";
