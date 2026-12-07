import type { TraditionEntry, TraditionId } from "./types";

/**
 * 어드민 폼에서 전통별 칸의 이름을 만드는 도우미입니다.
 * 폼(브라우저)과 검사 규칙(서버)이 같은 이름을 써야 하므로 한 곳에 둡니다.
 * 이 파일은 아무것도 가져오지 않아(타입만), 브라우저 묶음에 zod가 딸려 오지 않습니다.
 */

/** 전통 하나의 이야기에 있는 칸 이름들: episode, summary, figures, sources */
export type EntryKey = Exclude<keyof TraditionEntry, "tradition">;

/** 예) entryField("greek", "episode") → "episode_greek" */
export const entryField = (tradition: TraditionId, key: EntryKey) => `${key}_${tradition}`;
