import { describe, expect, it } from "vitest";

import { TRADITIONS } from "../model/types";
import { MOCK_MOTIFS as MOTIFS } from "./mock-data";

describe("원형 비교 데이터", () => {
  it("다섯 모티프가 이야기의 흐름(창세 → 인류의 기원 → 신들의 다툼 → 홍수 → 저승) 순서로 있다", () => {
    expect(MOTIFS.map((motif) => motif.slug)).toEqual([
      "creation",
      "human",
      "contest",
      "flood",
      "underworld",
    ]);
  });

  it("전통은 그리스·북유럽·한국 무속·메소포타미아·인도 다섯이다", () => {
    expect(TRADITIONS.map((tradition) => tradition.label)).toEqual([
      "그리스",
      "북유럽",
      "한국 무속",
      "메소포타미아",
      "인도",
    ]);
  });

  it("모든 모티프에 다섯 전통이 같은 순서로 한 번씩 있다", () => {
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

  it("한 모티프 안에서 이야기 이름이 겹치지 않는다", () => {
    for (const motif of MOTIFS) {
      const episodes = motif.entries.map((entry) => entry.episode);
      expect(new Set(episodes).size).toBe(episodes.length);
    }
  });
});
