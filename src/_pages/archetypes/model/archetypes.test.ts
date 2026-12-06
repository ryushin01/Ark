import { describe, expect, it } from "vitest";

import { MOTIFS, TRADITIONS } from "./archetypes";

describe("원형 비교 데이터", () => {
  it("창세·홍수·저승 세 모티프가 이 순서로 있다", () => {
    expect(MOTIFS.map((motif) => motif.id)).toEqual(["creation", "flood", "underworld"]);
  });

  it("모든 모티프에 그리스·북유럽·한국 무속 세 전통이 한 번씩 있다", () => {
    const traditions = TRADITIONS.map((tradition) => tradition.id);
    for (const motif of MOTIFS) {
      expect(motif.entries.map((entry) => entry.tradition)).toEqual(traditions);
    }
  });

  it("모든 항목에 이야기 이름·줄거리·주요 존재·출처가 있다", () => {
    for (const motif of MOTIFS) {
      expect(motif.common.length).toBeGreaterThan(0);
      expect(motif.differences.length).toBeGreaterThan(0);
      for (const entry of motif.entries) {
        expect(entry.episode).not.toBe("");
        expect(entry.summary).not.toBe("");
        expect(entry.sources).not.toBe("");
        expect(entry.figures.length).toBeGreaterThan(0);
      }
    }
  });
});
