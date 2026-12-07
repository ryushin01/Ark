import { type Page, test } from "@playwright/test";

/**
 * README 스크린샷 촬영 (pnpm screenshots, 먼저 pnpm build)
 * 결과: docs/images/*.jpg. 화면의 데이터는 모두 공개 자료와 목업 데이터입니다.
 */
/**
 * 화면 안에 들어온 그림을 모두 받을 때까지 기다립니다. 덜 받은 그림이 찍히지 않게 합니다.
 * 끝내 받지 않는 그림(무한 캔버스의 가장자리에 걸친 지연 로딩 그림 등)이 있어도 8초 뒤에는 그대로 찍습니다.
 */
const waitForImages = (page: Page) =>
  page
    .waitForFunction(
      () =>
        [...document.images]
          .filter((image) => {
            const box = image.getBoundingClientRect();
            return (
              box.width > 0 &&
              box.bottom > 0 &&
              box.top < window.innerHeight &&
              box.right > 0 &&
              box.left < window.innerWidth
            );
          })
          .every((image) => image.complete && image.naturalWidth > 0),
      undefined,
      { timeout: 8000 },
    )
    .catch(() => undefined);

async function shoot(page: Page, name: string) {
  await waitForImages(page);
  // 다 받은 그림이 드러나는 움직임이 끝나기를 잠깐 기다립니다.
  await page.waitForTimeout(800);
  await page.screenshot({ path: `docs/images/${name}.jpg`, type: "jpeg", quality: 80 });
}

async function scrollTo(page: Page, selector: string, offset = 0) {
  await page.evaluate(
    ([target, extra]) => {
      const element = document.querySelector(target as string);
      if (element)
        window.scrollTo(
          0,
          element.getBoundingClientRect().top + window.scrollY + (extra as number),
        );
    },
    [selector, offset],
  );
  await page.waitForTimeout(2000);
}

test.describe("데스크톱", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("홈", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2.2));
    await page.waitForTimeout(2000);
    await shoot(page, "home-hero");
    await scrollTo(page, "#pantheons", 330);
    await shoot(page, "home-timeline");
    await scrollTo(page, "#figures", -40);
    await page.getByRole("link", { name: /^오딘/ }).hover();
    await page.waitForTimeout(1200);
    await shoot(page, "home-index");
  });

  test("계열과 신", async ({ page }) => {
    await page.goto("/pantheons/greek", { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    await shoot(page, "pantheon");
    await page.goto("/figures/thor", { waitUntil: "networkidle" });
    await scrollTo(page, "#exhibits-title", -40);
    await shoot(page, "figure");
    await page.goto("/figures", { waitUntil: "networkidle" });
    await page.getByRole("searchbox").fill("바다");
    await page.waitForTimeout(1500);
    await shoot(page, "search");
    await page.goto("/archetypes", { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    await shoot(page, "archetypes");
  });
});

test.describe("비밀 전시실", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("진열장과 유물 상세", async ({ page }) => {
    await page.goto("/vault", { waitUntil: "networkidle" });
    await scrollTo(page, "#shield-of-achilles", 40);
    await shoot(page, "vault");
    await page.goto("/vault/mjolnir", { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    await shoot(page, "relic");
  });
});

test.describe("어드민", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("대시보드와 편집", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByRole("button", { name: "데모 계정으로 둘러보기" }).click();
    await page.getByRole("heading", { level: 1, name: "대시보드" }).waitFor();
    // 제목·설명이 떠오르는 등장 움직임(약 1.5초)이 끝난 뒤 찍습니다.
    await page.waitForTimeout(2500);
    await shoot(page, "admin-dashboard");
    await page.goto("/admin/figures/odin");
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.waitForTimeout(2500);
    await shoot(page, "admin-figure");
  });
});

test.describe("모바일", () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  test("홈, 신 상세, 비밀 전시실", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    await shoot(page, "mobile-home");
    await page.goto("/figures/amaterasu", { waitUntil: "networkidle" });
    await scrollTo(page, "#exhibits-title", -60);
    await shoot(page, "mobile-figure");
    await page.goto("/vault", { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    await shoot(page, "vault-mobile");
    await page.goto("/vault/mjolnir", { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    await shoot(page, "relic-mobile");
  });
});
