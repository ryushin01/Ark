// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const cacheLife = vi.fn<(profile: string) => void>();
vi.mock("next/cache", () => ({ cacheLife: (p: string) => cacheLife(p) }));
vi.mock("server-only", () => ({}));

const { setListCacheLife } = await import("./cache-life.server");

describe("목록 캐시 수명", () => {
  afterEach(() => {
    cacheLife.mockClear();
    vi.unstubAllEnvs();
  });

  it("평소에는 hours, 내장 데이터로 대신했으면 minutes", () => {
    setListCacheLife({ servingFallback: () => false });
    setListCacheLife({ servingFallback: () => true });
    expect(cacheLife.mock.calls.map((c) => c[0])).toEqual(["hours", "minutes"]);
  });

  it("Cloudflare 빌드(읽기 전용 정적 자산 캐시)에서는 기한이 지나 멈추지 않게 max", () => {
    vi.stubEnv("STATIC_CACHE_ONLY", "1");
    setListCacheLife({ servingFallback: () => true });
    expect(cacheLife.mock.calls.map((c) => c[0])).toEqual(["max"]);
  });
});
