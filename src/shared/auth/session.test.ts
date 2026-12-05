// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  createSessionToken,
  getSessionSecret,
  isPasswordCorrect,
  SESSION_MAX_AGE,
  verifySessionToken,
} from "./session";

const SECRET = "test-secret";

describe("admin session", () => {
  it("만든 토큰을 같은 키로 검사하면 역할을 돌려줍니다", async () => {
    const token = await createSessionToken("demo", SECRET, 1000);
    expect(await verifySessionToken(token, SECRET, 2000)).toEqual({
      role: "demo",
      expiresAt: 1000 + SESSION_MAX_AGE * 1000,
    });
  });

  it("역할을 바꾸거나 다른 키로 검사하면 거부합니다", async () => {
    const token = await createSessionToken("demo", SECRET);
    expect(await verifySessionToken(token.replace(/^demo/, "admin"), SECRET)).toBeNull();
    expect(await verifySessionToken(token, "other-secret")).toBeNull();
  });

  it("만료된 토큰과 키가 없는 경우를 거부합니다", async () => {
    const token = await createSessionToken("admin", SECRET, 0);
    expect(await verifySessionToken(token, SECRET, SESSION_MAX_AGE * 1000 + 1)).toBeNull();
    expect(await verifySessionToken(token, null, 1)).toBeNull();
  });

  it("운영 환경에서 비밀번호만 있고 키가 없으면 null입니다", () => {
    expect(getSessionSecret({ NODE_ENV: "production", ADMIN_PASSWORD: "pw" })).toBeNull();
    expect(getSessionSecret({ NODE_ENV: "development" })).toBeTruthy();
    expect(getSessionSecret({ NODE_ENV: "production", ADMIN_SESSION_SECRET: "x" })).toBe("x");
  });

  it("키와 비밀번호가 모두 없는 운영(데모 전용)은 공개 키로 demo 토큰만 인정합니다", async () => {
    const secret = getSessionSecret({ NODE_ENV: "production" });
    expect(secret).toBeTruthy();
    // NODE_ENV가 비어 있어도 같은 키여야 합니다. (Workers proxy 번들)
    expect(getSessionSecret({})).toBe(secret);
    const demo = await createSessionToken("demo", secret as string, 1000);
    expect(await verifySessionToken(demo, secret, 2000)).toMatchObject({ role: "demo" });
    const forged = await createSessionToken("admin", secret as string, 1000);
    expect(await verifySessionToken(forged, secret, 2000)).toBeNull();
  });

  it("관리자 비밀번호를 바꾸면 이전에 발급한 세션이 끊깁니다", async () => {
    const before = getSessionSecret({ ADMIN_SESSION_SECRET: "x", ADMIN_PASSWORD: "old" });
    const after = getSessionSecret({ ADMIN_SESSION_SECRET: "x", ADMIN_PASSWORD: "new" });
    expect(before).not.toBe(after);
    const token = await createSessionToken("admin", before as string, 1000);
    expect(await verifySessionToken(token, before, 2000)).toMatchObject({ role: "admin" });
    expect(await verifySessionToken(token, after, 2000)).toBeNull();
    // 비밀번호를 그대로 두면 다시 배포해도 세션이 유지됩니다.
    expect(getSessionSecret({ ADMIN_SESSION_SECRET: "x", ADMIN_PASSWORD: "old" })).toBe(before);
  });

  it("비밀번호가 같을 때만 통과합니다", async () => {
    expect(await isPasswordCorrect("open-sesame", "open-sesame", SECRET)).toBe(true);
    expect(await isPasswordCorrect("open", "open-sesame", SECRET)).toBe(false);
    expect(await isPasswordCorrect("anything", undefined, SECRET)).toBe(false);
  });
});
