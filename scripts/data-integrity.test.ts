/**
 * 엔티티 사이의 참조 검사: 목업 데이터가 서로 가리키는 신·자료가 실제로 있는지 확인합니다.
 * 여러 엔티티의 목업을 함께 읽어야 해서 FSD 슬라이스 밖(scripts)에 둡니다.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import { MOCK_EXHIBITS } from "../src/entities/exhibit/api/mock-data";
import { MOCK_FIGURES } from "../src/entities/figure/api/mock-data";
import { MOCK_GENEALOGIES } from "../src/entities/genealogy/api/mock-data";
import { genealogyNodesSchema } from "../src/entities/genealogy/model/schema";
import { MOCK_MOTIFS } from "../src/entities/motif/api/mock-data";
import { entriesSchema } from "../src/entities/motif/model/schema";
import { TRADITIONS } from "../src/entities/motif/model/types";
import { MOCK_RELICS } from "../src/entities/relic/api/mock-data";
import { MOCK_WORKS } from "../src/entities/work/api/mock-data";

// 행 검사 규칙은 서버 전용 파일이라, 테스트에서는 "server-only" 표시를 빈 모듈로 바꿔 읽습니다.
vi.mock("server-only", () => ({}));
const { archiveImageSchema } = await import("../src/shared/api/row-schemas.server");

const figures = new Set(MOCK_FIGURES.map((figure) => figure.slug));
const exhibits = new Set(MOCK_EXHIBITS.map((exhibit) => exhibit.id));

describe("목업 데이터 참조", () => {
  it("유물이 Ark에 있는 신·인물과 소장 자료를 가리킨다", () => {
    for (const relic of MOCK_RELICS) {
      for (const slug of relic.figureSlugs)
        expect(figures.has(slug), `${relic.slug}: ${slug}`).toBe(true);
      if (relic.exhibitId) expect(exhibits.has(relic.exhibitId), relic.exhibitId).toBe(true);
    }
  });

  it("소장 자료가 Ark에 있는 신·인물을 가리킨다", () => {
    for (const exhibit of MOCK_EXHIBITS)
      expect(figures.has(exhibit.figureSlug), exhibit.id).toBe(true);
  });
});

/**
 * 시드 데이터가 "DB에서 읽을 때의 검사 규칙"을 통과하는지 봅니다.
 * 시드는 운영 DB에 그대로 반영되므로, 여기서 통과하지 못하는 값은 운영에서 읽을 때 건너뛰어져 화면에서 사라집니다.
 */
describe("시드 데이터와 행 검사 규칙", () => {
  it("모든 소장 자료의 그림이 그림 규칙에 맞다", () => {
    for (const exhibit of MOCK_EXHIBITS)
      expect(archiveImageSchema.safeParse(exhibit.image).success, exhibit.id).toBe(true);
  });

  it("모든 영향 작품의 그림이 그림 규칙에 맞다", () => {
    for (const work of MOCK_WORKS)
      for (const image of work.images)
        expect(archiveImageSchema.safeParse(image).success, work.slug).toBe(true);
  });

  it("모든 계보가 계보 규칙에 맞다", () => {
    for (const genealogy of MOCK_GENEALOGIES)
      expect(genealogyNodesSchema.safeParse(genealogy.roots).success, genealogy.pantheonSlug).toBe(
        true,
      );
  });

  it("모든 모티프의 전통별 이야기가 규칙에 맞고, 가리키는 신화 계열이 Ark에 있다", async () => {
    for (const motif of MOCK_MOTIFS)
      expect(entriesSchema.safeParse(motif.entries).success, motif.slug).toBe(true);
    const { MOCK_PANTHEONS } = await import("../src/entities/pantheon/api/mock-data");
    const pantheons = new Set(MOCK_PANTHEONS.map((pantheon) => pantheon.slug));
    for (const tradition of TRADITIONS)
      expect(pantheons.has(tradition.pantheonSlug), tradition.id).toBe(true);
  });
});

describe("ZERO가 직접 읽는 목업 파일", () => {
  // ZERO의 자동 동기화는 Ark의 패키지를 설치하지 않고 이 파일들을 Node로 바로 읽는다.
  it.each([
    "figure/api/mock-data.ts",
    "figure/api/mock-data-sourced.ts",
    "figure/model/bonds.ts",
    "genealogy/api/mock-data.ts",
    "pantheon/api/mock-data.ts",
    "relic/api/mock-data.ts",
    "work/api/mock-data.ts",
  ])("%s는 타입 말고는 패키지를 가져오지 않는다", (file) => {
    const source = readFileSync(`src/entities/${file}`, "utf8");
    const imports = [...source.matchAll(/^import (?!type )[^;]*from "([^"]+)"/gm)].map(
      ([, from]) => from,
    );
    expect(imports.filter((from) => !from?.startsWith("."))).toEqual([]);
  });
});
