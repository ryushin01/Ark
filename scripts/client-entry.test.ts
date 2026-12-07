import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 엔티티의 브라우저용 진입점(index.ts)이 입력 규칙(model/schema.ts)의 "값"을 내보내지 않는지 봅니다.
 *
 * 왜 필요한가: schema.ts는 검증 라이브러리 zod를 가져옵니다. 브라우저에서 도는 컴포넌트가
 * `import { RELIC_KINDS } from "@/entities/relic"`처럼 index.ts에서 무엇 하나만 가져와도,
 * index.ts가 schema.ts의 값을 다시 내보내고 있으면 zod(gzip 31 kB)가 그 화면의 묶음에 딸려 옵니다.
 * 1.10.0에서 공개 화면 /vault가 그렇게 zod를 받게 된 것을 1.12.1에서 고쳤습니다.
 *
 * 규칙: index.ts에서 schema는 `export type { … }`으로만 내보냅니다(타입은 빌드하면 사라집니다).
 * 입력 규칙 자체는 서버 액션만 쓰므로 index.server.ts에서 내보냅니다.
 */
const ENTITIES = path.join(import.meta.dirname, "../src/entities");

/** `export { … } from "./model/schema"` 문장들을 찾습니다. `export type { … }`은 제외합니다. */
const valueExportsFromSchema = (source: string) =>
  [...source.matchAll(/export\s+(type\s+)?\{([^}]*)\}\s+from\s+"\.\/model\/schema"/g)]
    // 문장 전체가 type이면 건너뜁니다.
    .filter(([, typeOnly]) => !typeOnly)
    // 이름마다 `type Foo`로 적은 것도 타입이므로 뺍니다.
    .flatMap(([, , names = ""]) => names.split(","))
    .map((name) => name.trim())
    .filter((name) => name !== "" && !name.startsWith("type "));

describe("엔티티의 브라우저용 진입점", () => {
  const entities = readdirSync(ENTITIES, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  it("엔티티 폴더를 찾았다", () => {
    expect(entities).toContain("relic");
  });

  it.each(entities)("%s/index.ts는 입력 규칙(zod)의 값을 내보내지 않는다", (entity) => {
    const source = readFileSync(path.join(ENTITIES, entity, "index.ts"), "utf8");
    expect(valueExportsFromSchema(source)).toEqual([]);
  });

  it("찾는 식이 값 내보내기만 잡는다", () => {
    expect(
      valueExportsFromSchema(
        'export { NO_IMAGE, type RelicInput, relicInputSchema } from "./model/schema";',
      ),
    ).toEqual(["NO_IMAGE", "relicInputSchema"]);
    expect(valueExportsFromSchema('export type { RelicInput } from "./model/schema";')).toEqual([]);
  });
});
