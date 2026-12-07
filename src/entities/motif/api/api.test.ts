// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase } from "@/shared/api/index.test-utils";

import type { MotifInput } from "../model/schema";

vi.mock("server-only", () => ({}));

/** 캐시를 얼마나 오래 잡았는지 봅니다. */
const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheLife, cacheTag: () => {} }));

/** Supabase `motifs` 테이블을 메모리 가짜로 흉내 냅니다. */
const fake = createFakeSupabase();
vi.mock("@/shared/api/supabase.server", () => ({ getSupabase: () => fake.client }));

const { motifRepository } = await import("./table");
const { getMotif, getMotifs } = await import("./queries");
const { createMotif, deleteMotif, updateMotif } = await import("./mutations");
const { MOCK_MOTIFS } = await import("./mock-data");

const input: MotifInput = {
  slug: "test-motif",
  label: "시험 모티프",
  archetype: "시험용 원형입니다.",
  common: ["닮은 점"],
  differences: ["다른 점"],
  entries: [
    {
      tradition: "greek",
      episode: "이야기",
      summary: "줄거리",
      figures: ["제우스"],
      sources: "문헌",
    },
  ],
  order: 9,
};

beforeEach(async () => {
  fake.reset();
  cacheLife.mockReset();
  for (const motif of MOCK_MOTIFS) await motifRepository.insert(motif);
});

describe("모티프 조회", () => {
  it("순서대로 돌려주고, 행 ↔ 모델 왕복해도 같습니다", async () => {
    expect(fake.rows("motifs")[0]).toHaveProperty("sort_order");
    // 저장소가 순서를 뒤섞어 돌려줘도 order로 다시 정렬합니다.
    fake.rows("motifs").reverse();
    expect(await getMotifs()).toEqual(MOCK_MOTIFS);
    expect(cacheLife).toHaveBeenCalledWith("hours");
  });

  it("slug로 하나를 찾고, 없는 slug는 null입니다", async () => {
    expect(await getMotif("flood")).toEqual(MOCK_MOTIFS.find((motif) => motif.slug === "flood"));
    expect(await getMotif("none")).toBeNull();
  });

  it("Supabase를 읽지 못하면 시드로 대신하고 캐시를 짧게 잡습니다", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fake.fail("select", { message: "timeout" });
    expect(await getMotifs()).toEqual(MOCK_MOTIFS);
    expect(motifRepository.servingFallback()).toBe(true);
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});

describe("모티프 저장", () => {
  it("만들고, 같은 slug는 duplicate입니다", async () => {
    expect(await createMotif(input)).toEqual(input);
    expect(await getMotif("test-motif")).toEqual(input);
    expect(await createMotif(input)).toBe("duplicate");
  });

  it("고쳐도 주소 이름(slug)은 바뀌지 않고, 없는 모티프는 null입니다", async () => {
    const updated = await updateMotif("flood", { ...input, slug: "changed" });
    expect(updated).toEqual({ ...input, slug: "flood" });
    expect(await getMotif("flood")).toEqual(updated);
    expect(await getMotif("changed")).toBeNull();
    expect(await updateMotif("none", input)).toBeNull();
  });

  it("지운 모티프는 다시 찾을 수 없습니다", async () => {
    expect(await deleteMotif("flood")).toBe(true);
    expect(await getMotif("flood")).toBeNull();
    expect(await deleteMotif("flood")).toBe(false);
  });
});
