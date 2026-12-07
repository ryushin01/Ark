import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * E2E를 시작하기 전에 한 번 도는 점검입니다(playwright.config.ts의 globalSetup).
 *
 * 빌드가 "오프라인 데이터로 표시 중" 안내를 붙인 채 화면을 미리 만들었는지 봅니다.
 * 로컬의 .env.local이 꺼져 있는 Supabase를 가리키는 채로 `pnpm build`를 하면 그렇게 됩니다.
 * 그 빌드로 E2E를 돌리면 서버가 화면을 다시 만드는 순간 안내가 사라져 화면 높이가 달라지고,
 * 스크롤 위치를 견주는 테스트가 "가끔" 실패합니다. 원인을 찾기 어려운 실패라 시작 전에 막고 고치는 법을 알려 줍니다.
 *
 * 로컬 Supabase로 돌리는 모드(E2E_USE_LOCAL_SUPABASE: 스크린샷, 업로드 E2E)는 빌드도 그 값으로 하므로 건너뜁니다.
 */
export default function globalSetup() {
  if (process.env.E2E_USE_LOCAL_SUPABASE) return;
  /** 빌드가 미리 만들어 둔 첫 화면 */
  const home = path.join(process.cwd(), ".next/server/app/index.html");
  // 빌드가 없으면 서버가 뜨지 못해 Playwright가 스스로 알려 주므로 여기서는 넘어갑니다.
  if (!existsSync(home)) return;
  if (readFileSync(home, "utf8").includes("오프라인 데이터로 표시 중")) {
    throw new Error(
      [
        "빌드에 '오프라인 데이터로 표시 중' 안내가 들어 있습니다.",
        ".env.local의 Supabase에 닿지 못한 채 빌드한 결과물이라, E2E가 가끔 실패합니다.",
        "다시 빌드하세요: pnpm check build  (또는 SUPABASE_URL= SUPABASE_SECRET_KEY= pnpm build)",
      ].join("\n"),
    );
  }
}
