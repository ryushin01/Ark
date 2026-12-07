import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** 저장소 맨 위를 기준으로 파일을 글자로 읽습니다. */
const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");

/** globals.css의 `:root`에서 토큰 값을 꺼냅니다. 예) token("paper") → "#f9f9f9" */
function token(name: string) {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`).exec(
    read("src/_app/styles/globals.css"),
  );
  if (!match?.[1]) throw new Error(`globals.css에 --${name} 토큰이 없습니다.`);
  return match[1];
}

describe("전역 오류 화면", () => {
  // 이 화면은 전역 CSS 없이 그려져 색을 값으로 적어 둡니다. 토큰만 바꾸고 이 값을 잊으면 예전 색이 남습니다.
  it("바탕과 글자색이 디자인 토큰(--paper, --ink)과 같습니다", () => {
    const source = read("src/app/global-error.tsx");
    expect(source).toContain(`const PAPER = "${token("paper")}";`);
    expect(source).toContain(`const INK = "${token("ink")}";`);
  });
});
