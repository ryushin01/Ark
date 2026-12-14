import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { SITE } from "@/shared/config";

import { manifest } from "./manifest";

describe("웹 앱 매니페스트(/manifest.webmanifest)", () => {
  it("사이트 이름과 시작 주소를 알려 준다", () => {
    const result = manifest();
    expect(result.name).toBe(SITE.title);
    expect(result.short_name).toBe(SITE.name);
    expect(result.start_url).toBe("/");
    expect(result.lang).toBe("ko");
  });

  it("아이콘은 모두 사이트에 실제로 있는 파일이다", () => {
    const appDir = path.resolve(import.meta.dirname, "../../app");
    const icons = manifest().icons ?? [];
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      // "/icon.svg" → src/app/icon.svg (Next.js가 같은 이름의 주소로 내보냅니다)
      expect(existsSync(path.join(appDir, icon.src)), `${icon.src} 파일이 없습니다`).toBe(true);
    }
  });
});
