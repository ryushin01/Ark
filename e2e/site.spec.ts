import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { MOCK_EXHIBITS } from "../src/entities/exhibit/api/mock-data";
import { MOCK_FIGURES } from "../src/entities/figure/api/mock-data";
import { MOCK_PANTHEONS } from "../src/entities/pantheon/api/mock-data";

const PAGES = ["/", "/figures", "/deities", "/pantheons/greek", "/figures/odin", "/figures/loki"];
const WIDTHS = [375, 768, 1440];

/** 등장 애니메이션을 끄고 검사합니다. (사용자가 동작 줄이기를 켠 상태와 같습니다) */
test.use({ reducedMotion: "reduce" });

async function hasHorizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
}

for (const path of PAGES) {
  test(`${path}: 접근성 위반이 없습니다 (axe, WCAG 2.2 AA)`, async ({ page }) => {
    await page.goto(path);
    // content-visibility로 미룬 항목도 검사하도록 모두 그립니다.
    await page.addStyleTag({ content: "* { content-visibility: visible !important; }" });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });

  for (const width of WIDTHS) {
    test(`${path}: ${width}px에서 가로로 넘치지 않습니다`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      expect(await hasHorizontalOverflow(page)).toBe(false);
    });
  }
}

test("홈: 신화 계열을 오래된 문헌 순서로 보여 줍니다", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Ark — 세계 신화 도서관" }),
  ).toBeAttached();
  const timeline = page.locator("#pantheons ol > li");
  await expect(timeline).toHaveCount(MOCK_PANTHEONS.length);
  await expect(timeline.first()).toContainText("이집트 신화");
  await expect(timeline.last()).toContainText("도곤 신화");
});

test("홈: 대륙 버튼으로 신화 계열을 거릅니다", async ({ page }) => {
  await page.goto("/");
  const filters = page.getByRole("group", { name: "대륙으로 거르기" });
  const africa = filters.getByRole("button", { name: /^아프리카/ });
  await africa.click();
  await expect(africa).toHaveAttribute("aria-pressed", "true");
  const timeline = page.locator("#pantheons ol > li");
  await expect(timeline).toHaveCount(
    MOCK_PANTHEONS.filter((pantheon) => pantheon.continent === "africa").length,
  );
  await expect(timeline.first()).toContainText("이집트 신화");
  await filters.getByRole("button", { name: /^전체/ }).click();
  await expect(timeline).toHaveCount(MOCK_PANTHEONS.length);
});

test("신 찾기: 영역으로 찾고 대륙으로 거른 뒤 신 화면으로 이동합니다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "메뉴" }).click();
  await page.getByRole("dialog", { name: "메뉴" }).getByRole("link", { name: "찾기" }).click();
  await expect(page).toHaveURL(/\/figures$/);
  await expect(page.getByRole("heading", { level: 1, name: "신과 영웅 찾기" })).toBeVisible();

  // 앞 화면(홈)의 신 색인은 Next.js가 숨긴 채 남겨 두므로 보이는 링크만 셉니다.
  const cards = page.locator('a[href^="/figures/"]').filter({ visible: true });
  await expect(cards).toHaveCount(MOCK_FIGURES.length);
  await page.getByRole("searchbox", { name: "이름·별칭·영역·유물로 찾기" }).fill("천둥");
  await expect(page.getByText(/^신과 인물 \d+명$/)).toBeVisible();
  await page.getByRole("button", { name: /^아프리카/ }).click();
  await expect(cards).toHaveCount(1);
  await cards.first().click();
  await expect(page).toHaveURL(/\/figures\/shango$/);
});

test("홈 → 계열 → 신: 링크를 따라 상세 화면으로 이동합니다", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: /그리스 신화/ })
    .first()
    .click();
  await expect(page).toHaveURL("/pantheons/greek");
  await expect(page.getByRole("heading", { level: 1, name: "그리스 신화" })).toBeVisible();

  await page
    .getByRole("region", { name: "신과 영웅" })
    .getByRole("link", { name: /^제우스/ })
    .click();
  await expect(page).toHaveURL("/figures/zeus");
  await expect(page.getByRole("heading", { level: 1, name: "제우스" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "현재 위치" })).toContainText("그리스 신화");
});

test("신 상세: 모든 자료 이미지에 대체 텍스트가 있고, 출처는 바닥글의 '자료 출처'로 잇습니다", async ({
  page,
}) => {
  await page.goto("/figures/odin");
  const figures = page.locator("#exhibits-title ~ ol figure");
  await expect(figures).toHaveCount(
    MOCK_EXHIBITS.filter((item) => item.figureSlug === "odin").length,
  );
  for (const figure of await figures.all()) {
    await expect(figure.locator("img")).toHaveAttribute("alt", /.+/);
    // 그림마다의 저작자·라이선스는 화면에 적지 않고 README의 출처와 docs/credits.md에 모읍니다.
    await expect(figure.getByRole("link")).toHaveCount(0);
  }
  await expect(page.getByRole("link", { name: "자료 출처" })).toHaveAttribute(
    "href",
    "https://github.com/ryushin01/Ark#출처",
  );
});

test("분류: 신 상세에 분류를 보여 주고, 신 찾기에서 분류로 거릅니다", async ({ page }) => {
  await page.goto("/figures/heracles");
  await expect(page.getByText("Heracles · 영웅")).toBeVisible();
  await page.goto("/figures/fenrir");
  await expect(page.getByText("Fenrir · 몬스터 · 신수")).toBeVisible();

  await page.goto("/figures");
  const kinds = page.getByRole("group", { name: "분류로 거르기" });
  await kinds.getByRole("button", { name: /^영웅/ }).click();
  await page.getByRole("searchbox", { name: "이름·별칭·영역·유물로 찾기" }).fill("고구려");
  const cards = page.locator('a[href^="/figures/"]').filter({ visible: true });
  await expect(cards).toHaveCount(3);
  await expect(cards.filter({ hasText: "동명성왕" })).toHaveCount(1);
  await expect(cards.filter({ hasText: "유화" })).toHaveCount(1);
  await expect(cards.filter({ hasText: "호동왕자" })).toHaveCount(1);
});

test("신 찾기: 띄어쓰기·초성·유물 이름으로 찾습니다", async ({ page }) => {
  await page.goto("/figures");
  const input = page.getByRole("searchbox", { name: "이름·별칭·영역·유물로 찾기" });
  const card = (name: string) =>
    page.getByRole("link", { name: new RegExp(`^${name}`) }).filter({ visible: true });
  // 한 글자씩 입력해도 띄어쓰기가 지워지지 않습니다.
  await input.pressSequentially(" Baba Yaga");
  await expect(input).toHaveValue(" Baba Yaga");
  await expect(card("바바 야가")).toBeVisible();
  // 지닌 유물 이름으로 찾습니다.
  await input.fill("묠니르");
  await expect(card("토르")).toBeVisible();
  // 초성으로 찾습니다.
  await input.fill("ㅇㄷ");
  await expect(card("오딘")).toBeVisible();
});

test("신 찾기: 검색 상태를 주소로 공유하고 다시 엽니다", async ({ page }) => {
  await page.goto("/figures?q=%EC%B2%9C%EB%91%A5&continent=africa");
  await expect(page.getByRole("searchbox", { name: "이름·별칭·영역·유물로 찾기" })).toHaveValue(
    "천둥",
  );
  const cards = page.locator('a[href^="/figures/"]').filter({ visible: true });
  await expect(cards).toHaveCount(1);
  await page
    .getByRole("group", { name: "분류로 거르기" })
    .getByRole("button", { name: /^신/ })
    .click();
  await expect(page).toHaveURL(/[?&]kind=god/);
  await expect(page).toHaveURL(/[?&]continent=africa/);
});

test("분야별 신: 차례로 분야에 가고, 이름순으로 바꾸고, 신 상세와 서로 잇습니다", async ({
  page,
}) => {
  await page.goto("/deities");
  await expect(page.getByRole("heading", { level: 1, name: "맡은 일로 보는 신들" })).toBeVisible();
  const sun = page.getByRole("region", { name: /^태양과 빛/ });
  await page
    .getByRole("navigation", { name: "분야 차례" })
    .getByRole("link", { name: /^태양과 빛/ })
    .click();
  await expect(page).toHaveURL(/#sun$/);
  await expect(sun).toBeInViewport();
  // 시대순에서는 이집트의 라가, 이름순에서는 가나다가 빠른 신이 먼저 나옵니다.
  await expect(sun.getByRole("listitem").first()).toContainText("라");
  await page.getByRole("button", { name: "이름순" }).click();
  await expect(page.getByRole("button", { name: "이름순" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const names = await sun.getByRole("link").allTextContents();
  expect(names).toEqual(names.toSorted(new Intl.Collator("ko").compare));

  await sun.getByRole("link", { name: /^아마테라스/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "아마테라스" })).toBeVisible();
  await expect(page.getByRole("link", { name: "태양과 빛" })).toHaveAttribute(
    "href",
    "/deities#sun",
  );
});

test("더한 인물의 소개 아래에 이야기가 전하는 글과 참고 링크를 적습니다", async ({ page }) => {
  await page.goto("/figures/vesta");
  await expect(page.getByText(/^전하는 글: 오비디우스 「축제력」/)).toBeVisible();
  await expect(page.getByRole("link", { name: /^더 찾아보기/ })).toHaveAttribute(
    "href",
    /^https:\/\/en\.wikipedia\.org\/wiki\//,
  );
  // 따로 적어 두지 않은 인물에는 나오지 않습니다.
  await page.goto("/figures/zeus");
  await expect(page.getByRole("heading", { level: 1, name: "제우스" })).toBeVisible();
  await expect(page.getByText(/^전하는 글:/)).toHaveCount(0);
});

test("자료가 없는 신은 안내 문구를 보여 줍니다", async ({ page }) => {
  // 특정 신을 정해 두면 그 신에 자료가 생기는 순간 깨지므로, 목업 데이터에서 자료가 없는 신을 찾습니다.
  const withExhibits = new Set(MOCK_EXHIBITS.map((exhibit) => exhibit.figureSlug));
  const empty = MOCK_FIGURES.find((figure) => !withExhibits.has(figure.slug));
  test.skip(
    !empty,
    "지금은 모든 신에 자료가 있습니다. 안내 문구는 ExhibitGallery의 Empty 스토리가 검사합니다.",
  );
  await page.goto(`/figures/${empty!.slug}`);
  await expect(page.getByText("아직 등록된 자료가 없습니다.")).toBeVisible();
});

test("본문 바로가기: 첫 Tab에 나타나고 누르면 본문으로 초점이 갑니다", async ({ page }) => {
  await page.goto("/figures/zeus");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "본문 바로가기" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test("작은 화면 메뉴: 열고 Esc로 닫으면 초점이 메뉴 버튼으로 돌아옵니다", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/pantheons/norse");
  const menuButton = page.getByRole("button", { name: "메뉴" });
  await menuButton.click();
  const dialog = page.getByRole("dialog", { name: "메뉴" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link", { name: "신과 영웅" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(menuButton).toBeFocused();
});

test("화면 설정: 주석과 움직임을 끄면 다시 들어와도 유지됩니다", async ({ page }) => {
  await page.goto("/figures/zeus");
  const annotations = page.getByRole("button", { name: "주석" });
  await expect(annotations).toHaveAttribute("aria-pressed", "true");
  await annotations.click();
  await expect(annotations).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("html")).toHaveAttribute("data-annotations", "off");
  await page.getByRole("button", { name: "움직임" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-annotations", "off");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(page.getByRole("button", { name: "주석" })).toHaveAttribute("aria-pressed", "false");
});

test.describe("악보 무대", () => {
  test.use({ reducedMotion: "no-preference" });

  test("스크롤하면 재생선의 계열이 바뀝니다", async ({ page }) => {
    await page.goto("/");
    const link = page.getByRole("link", { name: /계열 보기$/ });
    await expect(link).toHaveAttribute("href", "/pantheons/egyptian");
    await page.evaluate(() => {
      const section = document.querySelector("section")!;
      window.scrollTo(0, section.offsetHeight - window.innerHeight);
    });
    await expect(link).toHaveAttribute("href", "/pantheons/dogon");
  });

  test("홈: 소개를 건너뛰고 계열 목록으로 가도 목록의 자리가 밀리지 않습니다", async ({ page }) => {
    await page.goto("/");
    const list = page.getByRole("region", { name: "신화의 계열" });
    /** 문서 맨 위에서 목록까지의 거리(px) */
    const offset = () =>
      list.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    const before = await offset();
    await list.evaluate((element) => element.scrollIntoView({ behavior: "instant" }));
    // 화면 가까이 온 구역이 실제로 그려질 때까지 두 프레임 기다립니다.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(0))),
        ),
    );
    expect(Math.abs((await offset()) - before)).toBeLessThan(1);
  });

  test("키보드로 필름의 링크에 들어오면 그 계열까지 스크롤합니다", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "인도 신화" }).first().focus();
    await expect(page.getByRole("link", { name: /계열 보기$/ })).toHaveAttribute(
      "href",
      "/pantheons/hindu",
    );
  });
});

test("영향 아카이브는 기능 플래그가 꺼져 있으면 404이고 메뉴에도 없습니다", async ({ page }) => {
  const response = await page.goto("/archive");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "찾는 기록이 이 도서관에 없습니다." }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "아카이브" })).toHaveCount(0);
});

test("보안 헤더가 있고, CSP가 화면의 리소스를 막지 않습니다", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) violations.push(message.text());
  });
  const response = await page.goto("/figures/odin");
  const headers = response?.headers() ?? {};
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");

  // 이미지를 끝까지 내려 모두 불러오게 한 뒤 확인합니다.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState("networkidle");
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(violations).toEqual([]);
});

test.describe("화면 전환", () => {
  // 이 파일은 기본으로 동작 줄이기를 켜 두므로(위 test.use), 전환을 보려면 끕니다.
  test.use({ reducedMotion: "no-preference" });

  /**
   * 전환 중의 겹친 화면(라우트 경계) 수의 최댓값과, 라우트 경계에 걸린 Web Animations(SSGOI) 수를 기록합니다.
   * 전환 중에는 떠나는 화면과 들어오는 화면이 함께 있습니다.
   */
  async function trackOverlap(page: Page) {
    await page.evaluate(() => {
      const w = window as unknown as { __maxPages: number; __boundaryAnims: number };
      w.__maxPages = 0;
      w.__boundaryAnims = 0;
      const seen = new WeakSet<Animation>();
      const tick = () => {
        w.__maxPages = Math.max(
          w.__maxPages,
          document.querySelectorAll("[data-ssgoi-transition]").length,
        );
        for (const animation of document.getAnimations()) {
          const target = (animation.effect as KeyframeEffect | null)?.target;
          if (seen.has(animation) || !target?.matches("[data-ssgoi-transition]")) continue;
          seen.add(animation);
          w.__boundaryAnims += 1;
        }
        requestAnimationFrame(tick);
      };
      tick();
    });
  }
  const tracked = (page: Page) =>
    page.evaluate(() => {
      const w = window as unknown as { __maxPages: number; __boundaryAnims: number };
      return { pages: w.__maxPages, animations: w.__boundaryAnims };
    });
  const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
  const boundary = (page: Page) => page.locator("[data-ssgoi-transition]");

  /** 지금 화면에서 index번째 신 링크를 눌러 그 신 화면이 자리 잡을 때까지 기다립니다. 누르기 전 스크롤 위치를 돌려줍니다. */
  async function openFigureLink(page: Page, index: number) {
    const link = page.locator('main a[href^="/figures/"]').filter({ visible: true }).nth(index);
    const href = await link.getAttribute("href");
    await link.scrollIntoViewIfNeeded();
    const before = await scrollY(page);
    await trackOverlap(page);
    await link.click();
    await expect(page).toHaveURL(href!);
    await expect(boundary(page)).toHaveCount(1);
    await expect(boundary(page)).toHaveAttribute("data-ssgoi-transition", href!);
    return before;
  }

  /** 뒤로 가서 그 화면의 경계와 내용이 보이고, 보던 자리로 돌아왔는지 확인합니다. */
  async function expectBackTo(page: Page, path: string, y: number) {
    await expect(page).toHaveURL(path);
    await expect(boundary(page)).toHaveCount(1);
    await expect(boundary(page)).toHaveAttribute("data-ssgoi-transition", path);
    await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
    // 한 번 잰 값으로 거리만 봅니다(위아래 경계를 따로 재면 지나가는 값에 통과할 수 있음).
    await expect.poll(async () => Math.abs((await scrollY(page)) - y)).toBeLessThan(5);
  }

  test("신 목록에서 신 화면으로 들어가면 두 화면이 겹쳐 움직이고, 새 화면은 맨 위에서 시작하며, 뒤로 가면 보던 자리로 돌아온다", async ({
    page,
  }) => {
    await page.goto("/figures");
    const listScroll = await openFigureLink(page, 8);
    expect(listScroll).toBeGreaterThan(0);
    const { pages, animations } = await tracked(page);
    expect(pages).toBe(2);
    expect(animations).toBeGreaterThan(0);
    // 새 화면은 맨 위에서 시작합니다.
    expect(await scrollY(page)).toBe(0);
    await page.goBack();
    await expectBackTo(page, "/figures", listScroll);
    await expect(
      page.locator('main a[href^="/figures/"]').filter({ visible: true }).first(),
    ).toBeVisible();
  });

  test("신 화면에서 다른 신으로 갔다가 뒤로·앞으로 가도 보던 자리로 돌아온다", async ({ page }) => {
    await page.goto("/figures");
    await openFigureLink(page, 0);
    const from = new URL(page.url()).pathname;
    // 같은 계열의 다른 신(화면 아래쪽)으로 갑니다.
    const links = page.locator('main a[href^="/figures/"]').filter({ visible: true });
    const detailScroll = await openFigureLink(page, (await links.count()) - 1);
    expect(detailScroll).toBeGreaterThan(0);
    const to = new URL(page.url()).pathname;
    await page.goBack();
    await expectBackTo(page, from, detailScroll);
    await page.goForward();
    await expectBackTo(page, to, 0);
  });

  test("새로고침한 뒤 뒤로 가도 보던 자리로 돌아온다", async ({ page }) => {
    await page.goto("/figures");
    const listScroll = await openFigureLink(page, 20);
    await page.reload();
    await page.goBack();
    await expectBackTo(page, "/figures", listScroll);
  });

  test("동작 줄이기를 켜면 화면 전환 없이 바로 바뀐다", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/figures");
    await openFigureLink(page, 0);
    // 화면이 겹치지 않고, 라우트 경계에 애니메이션(투명도·이동)도 걸리지 않습니다.
    expect(await tracked(page)).toEqual({ pages: 1, animations: 0 });
  });

  test("동작 줄이기를 켜도 신 화면에서 뒤로 가면 목록의 보던 자리로 돌아온다", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/figures");
    const listScroll = await openFigureLink(page, 20);
    expect(listScroll).toBeGreaterThan(0);
    await page.goBack();
    await expectBackTo(page, "/figures", listScroll);
  });

  /**
   * 스크롤 위치가 30프레임 동안 그대로일 때까지 기다린 뒤 그 위치를 돌려줍니다(부드러운 스크롤이 끝날 때까지).
   * SSGOI는 화면이 열린 직후 10프레임 동안의 스크롤을 기록하지 않으므로, 그 뒤에 스크롤합니다.
   */
  const settledScrollY = (page: Page) =>
    page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let last = window.scrollY;
          let same = 0;
          const tick = () => {
            if (window.scrollY !== last) {
              last = window.scrollY;
              same = 0;
            } else if (++same >= 30) return resolve(Math.round(last));
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );

  // SSGOI 7.5.0은 문서의 첫 화면을 맨 위로 보내 브라우저가 되살린 위치를 지웠습니다(실측 2390 → 0).
  // patches/@ssgoi__core@7.5.0.patch로 첫 화면은 스크롤을 옮기지 않고 위치만 기록합니다.
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`새로고침해도 보던 자리를 지킨다(동작 줄이기: ${reducedMotion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto("/figures");
      await expect(boundary(page)).toHaveCount(1);
      await settledScrollY(page);
      await page.mouse.wheel(0, 2400);
      const listScroll = await settledScrollY(page);
      expect(listScroll).toBeGreaterThan(1000);
      // 내용이 늦게 오는 화면(cacheComponents)에서도 결과가 매번 같도록 화면 스크립트를 1초 늦춥니다.
      await page.route("**/_next/static/chunks/**", async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        await route.continue();
      });
      await page.reload();
      await expect(boundary(page)).toHaveCount(1);
      await expect
        .poll(async () => Math.abs((await settledScrollY(page)) - listScroll), { timeout: 15_000 })
        .toBeLessThan(5);
      // 늦춰 둔 요청이 아직 남아 있어도 오류 없이 걷어 냅니다. (unroute는 남은 처리기가 뒤늦게 응답하면 오류를 냅니다)
      await page.unrouteAll({ behavior: "ignoreErrors" });
    });
  }
});

test.describe("등장 효과 앞당기기", () => {
  // 이 파일은 기본으로 동작 줄이기를 켜 두어(위 test.use) 처음부터 다 보이므로, 끄고 확인합니다.
  test.use({ reducedMotion: "no-preference" });

  const odin = MOCK_FIGURES.find((figure) => figure.slug === "odin");
  const opacity = (page: Page, text: string) =>
    page.getByText(text, { exact: true }).evaluate((element) => getComputedStyle(element).opacity);

  test("자바스크립트 번들을 받지 못해도 첫 화면의 글과 스크롤해 들어간 글이 드러납니다", async ({
    page,
  }) => {
    await page.route(/\/_next\/static\/.*\.js$/, (route) => route.abort());
    await page.goto("/figures/odin");
    await expect.poll(() => opacity(page, odin?.summary ?? "")).toBe("1");

    const quote = page.getByText("이 일들은 한 번도 일어난 적이 없지만, 언제나 존재한다.");
    await quote.scrollIntoViewIfNeeded();
    await expect(quote).toHaveAttribute("data-revealed", "");
  });

  test("React가 넘겨받으면 앞당기기 관찰을 끝내고, 그 뒤는 React가 드러냅니다", async ({
    page,
  }) => {
    await page.goto("/figures/odin");
    await expect.poll(() => opacity(page, odin?.summary ?? "")).toBe("1");
    await expect.poll(() => page.evaluate(() => "__arkEarlyReveal" in window)).toBe(false);
  });
});

test("검색 주소와 상세 화면은 canonical 주소를 밝힙니다", async ({ page }) => {
  const canonical = page.locator('link[rel="canonical"]');
  await page.goto("/figures?q=%EC%B2%9C%EB%91%A5");
  await expect(canonical).toHaveAttribute("href", /\/figures$/);
  await page.goto("/figures/odin");
  await expect(canonical).toHaveAttribute("href", /\/figures\/odin$/);
  await page.goto("/");
  await expect(canonical).toHaveAttribute("href", /^https:\/\/[^/]+\/?$/);
});

test("신 찾기의 첫 줄 카드 이미지는 지연 로딩하지 않습니다 (LCP)", async ({ page }) => {
  await page.goto("/figures");
  const images = page.locator('a[href^="/figures/"] img').filter({ visible: true });
  await expect(images.first()).toHaveAttribute("loading", "eager");
  await expect(images.first()).toHaveAttribute("fetchpriority", "high");
  await expect(images.nth(3)).toHaveAttribute("loading", "lazy");
});
