// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { entryField, TRADITIONS } from "@/entities/motif";
import {
  createCookieJar,
  formDataOf,
  resetMockTables,
  signInAs,
} from "@/shared/auth/index.test-utils";
import { INITIAL_FORM_STATE } from "@/shared/lib";

vi.mock("server-only", () => ({}));

const jar = createCookieJar();
const updateTag = vi.fn();
vi.mock("next/cache", () => ({ updateTag, cacheTag: () => {}, cacheLife: () => {} }));
vi.mock("next/headers", () => ({ cookies: async () => jar, headers: async () => new Headers() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", async () => ({
  redirect: (await import("@/shared/auth/index.test-utils")).redirectTo,
}));

const { saveMotifAction, deleteMotifAction } = await import("./actions");
const { getMotif, MOTIF_TAG } = await import("@/entities/motif/index.server");

/** 모든 칸을 채운 폼 값 */
const valid: Record<string, string> = {
  slug: "trickster",
  label: "장난꾸러기",
  archetype: "질서를 흔드는 이가 세계를 바꿉니다.",
  common: "속임수로 얻습니다.\n끝내 벌을 받습니다.",
  differences: "그리스는 불을 훔칩니다.",
  order: "6",
  ...Object.fromEntries(
    TRADITIONS.flatMap(({ id, label }) => [
      [entryField(id, "episode"), `${label}의 이야기`],
      [entryField(id, "summary"), "줄거리"],
      [entryField(id, "figures"), "하나, 둘"],
      [entryField(id, "sources"), "문헌"],
    ]),
  ),
};

beforeEach(async () => {
  resetMockTables();
  jar.clear();
  updateTag.mockReset();
  await signInAs(jar, "admin");
});

describe("saveMotifAction", () => {
  it("데모 계정은 저장하지 않고 입력값을 그대로 돌려줍니다", async () => {
    jar.clear();
    await signInAs(jar, "demo");
    const state = await saveMotifAction(null, INITIAL_FORM_STATE, formDataOf(valid));
    expect(state.message).toContain("데모 계정은 둘러보기만");
    expect(state.values).toMatchObject({ label: "장난꾸러기", episode_greek: "그리스의 이야기" });
    expect(await getMotif("trickster")).toBeNull();
  });

  it("잘못된 입력은 칸별 오류(전통별 칸 포함)와 입력값을 돌려줍니다", async () => {
    const state = await saveMotifAction(
      null,
      INITIAL_FORM_STATE,
      formDataOf({ ...valid, label: "", [entryField("norse", "summary")]: " " }),
    );
    expect(Object.keys(state.fieldErrors ?? {}).sort()).toEqual(["label", "summary_norse"]);
    expect(state.message).toContain("고칠 칸이 2개");
    expect(state.values).toMatchObject({ slug: "trickster" });
  });

  it("새로 만들면 저장한 뒤 목록 주소(?saved=)로 이동하고 캐시를 비웁니다", async () => {
    await expect(
      saveMotifAction(null, INITIAL_FORM_STATE, formDataOf(valid)),
    ).rejects.toMatchObject({ url: "/admin/motifs?saved=trickster" });
    expect(updateTag).toHaveBeenCalledWith(MOTIF_TAG);
    expect(await getMotif("trickster")).toMatchObject({
      label: "장난꾸러기",
      common: ["속임수로 얻습니다.", "끝내 벌을 받습니다."],
      order: 6,
    });
    expect((await getMotif("trickster"))?.entries).toHaveLength(TRADITIONS.length);
  });

  it("이미 있는 주소 이름이면 중복 오류를 돌려줍니다", async () => {
    const state = await saveMotifAction(
      null,
      INITIAL_FORM_STATE,
      formDataOf({ ...valid, slug: "flood" }),
    );
    expect(state.message).toBe("같은 주소 이름을 쓰는 모티프가 이미 있습니다.");
  });

  it("고칠 때는 주소 이름을 바꾸지 않습니다", async () => {
    await expect(
      saveMotifAction("flood", INITIAL_FORM_STATE, formDataOf({ ...valid, slug: "changed" })),
    ).rejects.toMatchObject({ url: "/admin/motifs?saved=flood" });
    expect((await getMotif("flood"))?.label).toBe("장난꾸러기");
    expect(await getMotif("changed")).toBeNull();
  });

  it("사라진 모티프를 고치면 알립니다", async () => {
    const state = await saveMotifAction("gone", INITIAL_FORM_STATE, formDataOf(valid));
    expect(state).toMatchObject({ status: "error", message: "이미 삭제된 모티프입니다." });
  });
});

describe("deleteMotifAction", () => {
  it("데모 계정은 지우지 못합니다", async () => {
    jar.clear();
    await signInAs(jar, "demo");
    const state = await deleteMotifAction("flood");
    expect(state.message).toContain("데모 계정은 둘러보기만");
    expect(await getMotif("flood")).not.toBeNull();
  });

  it("지운 뒤 목록 주소(?deleted=)로 이동합니다", async () => {
    await expect(deleteMotifAction("flood")).rejects.toMatchObject({
      url: "/admin/motifs?deleted=flood",
    });
    expect(await getMotif("flood")).toBeNull();
  });
});
