import { z } from "zod";

import type { ArchiveImage } from "@/shared/lib";

import "server-only";

/**
 * DB에서 읽은 행의 값을 검사하는 규칙 모음 (서버 전용)
 *
 * 왜 필요한가: DB의 text 컬럼은 타입이 그냥 string이고 jsonb 컬럼은 "아무 JSON"입니다.
 * 예전에는 `row.kind as RelicKind`처럼 "이 모양일 것"이라고 단언했는데, 단언은 실제 값을 확인하지 않습니다.
 * 누가 DB를 직접 고쳐 엉뚱한 값이 들어가면 그대로 화면까지 가서 오류가 납니다.
 * 읽을 때 실제로 검사하면, 잘못된 행 하나만 건너뛰고 나머지는 정상으로 보여 줄 수 있습니다(repository.server.ts).
 *
 * 이 파일은 zod를 쓰므로 `import "server-only"`로 브라우저 묶음에 들어가지 못하게 막아 둡니다.
 */

/** 정해진 값 가운데 하나인지 검사하는 규칙을 만듭니다. 예) enumOf(RELIC_KINDS) */
export const enumOf = <const T extends readonly [string, ...string[]]>(values: T) => z.enum(values);

/**
 * 자료 그림 한 장(jsonb)의 규칙. `z.ZodType<ArchiveImage>`로 적어 두면 규칙과 타입이 어긋날 때 타입 검사가 잡아 줍니다.
 * (타입에 칸을 더하고 여기를 빼먹으면 오류가 납니다)
 */
export const archiveImageSchema: z.ZodType<ArchiveImage> = z.object({
  src: z.string().min(1),
  width: z.number().positive(),
  height: z.number().positive(),
  alt: z.string(),
  credit: z.object({
    artist: z.string().nullable(),
    license: z.string(),
    licenseUrl: z.string().nullable(),
    sourceUrl: z.string(),
  }),
});
