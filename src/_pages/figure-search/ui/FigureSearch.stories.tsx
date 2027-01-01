import { expect, userEvent, within } from "storybook/test";

import { FigureSearch } from "./FigureSearch";

import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Pages/FigureSearch/FigureSearch",
  component: FigureSearch,
  parameters: { layout: "padded" },
  // 검색 상태가 주소에 남으므로, 스토리마다 검색 값을 지우고 시작합니다.
  beforeEach: () => {
    const params = new URLSearchParams(window.location.search);
    ["q", "continent", "kind"].forEach((key) => params.delete(key));
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  },
  args: {
    items: [
      {
        slug: "zeus",
        name: "제우스",
        nameEn: "Zeus",
        epithet: "신들의 왕",
        domains: ["하늘", "천둥", "정의"],
        pantheonName: "그리스 신화",
        continent: "europe",
        kind: "god",
        kindLabel: "신",
        exhibitCount: 1,
        relics: ["아이기스", "Aegis"],
        fields: [],
        image: {
          src: "/images/exhibits/zeus-otricoli.jpg",
          width: 1200,
          height: 1600,
        },
      },
      {
        slug: "shango",
        name: "샹고",
        nameEn: "Shango",
        epithet: "천둥과 번개의 오리샤",
        domains: ["천둥", "번개", "정의", "춤"],
        pantheonName: "요루바 신화",
        continent: "africa",
        kind: "god",
        kindLabel: "신",
        exhibitCount: 0,
        relics: [],
        fields: [],
        image: null,
      },
      {
        slug: "tangaroa",
        name: "탕가로아",
        nameEn: "Tangaroa",
        epithet: "바다의 신",
        domains: ["바다", "물고기", "창조"],
        pantheonName: "폴리네시아 신화",
        continent: "oceania",
        kind: "god",
        kindLabel: "신",
        exhibitCount: 0,
        relics: [],
        fields: [],
        image: null,
      },
      {
        slug: "heracles",
        name: "헤라클레스",
        nameEn: "Heracles",
        epithet: "열두 과업의 영웅",
        domains: ["영웅", "힘"],
        pantheonName: "그리스 신화",
        continent: "europe",
        kind: "hero",
        kindLabel: "영웅",
        exhibitCount: 0,
        relics: [],
        fields: [],
        image: null,
      },
    ],
  },
} satisfies Meta<typeof FigureSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 처음에는 모두 보여 줍니다. */
export const Default: Story = {};

/** 영역으로 찾고 대륙으로 한 번 더 거릅니다. 결과 개수는 화면 낭독기에 알립니다. */
export const SearchByDomain: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByRole("searchbox", { name: "이름·별칭·영역·유물로 찾기" }),
      "천둥",
    );
    await expect(canvas.getByText("신과 인물 2명")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /^아프리카/ }));
    await expect(canvas.getByText("신과 인물 1명")).toBeVisible();
    await expect(canvas.getByRole("link", { name: /^샹고/ })).toBeVisible();
  },
};

/** 초성이나 지닌 유물 이름으로도 찾습니다. */
export const SearchByChoseongAndRelic: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("searchbox", { name: "이름·별칭·영역·유물로 찾기" });
    await userEvent.type(input, "ㅎㄹㅋ");
    await expect(canvas.getByText("신과 인물 1명")).toBeVisible();
    await expect(canvas.getByRole("link", { name: /^헤라클레스/ })).toBeVisible();
    await userEvent.clear(input);
    await userEvent.type(input, "아이기스");
    await expect(canvas.getByRole("link", { name: /^제우스/ })).toBeVisible();
    await expect(canvas.getByText("신과 인물 1명")).toBeVisible();
  },
};

/** 왜 찾아졌는지 보여 줍니다: 맞은 글자를 강조하고, 카드에 없는 글(영역·유물)에서 찾았으면 한 줄을 덧붙입니다. */
export const ShowsWhyFound: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("searchbox", { name: "이름·별칭·영역·유물로 찾기" });
    // 유물 이름으로 찾으면 카드에 "유물 · 아이기스"가 붙고, 맞은 글자(아이기)가 강조됩니다.
    await userEvent.type(input, "아이기");
    const zeus = canvas.getByRole("link", { name: /^제우스/ });
    await expect(zeus).toHaveTextContent("유물 · 아이기스");
    await expect(zeus.querySelector("mark")).toHaveTextContent("아이기");
    // 이름에서 맞으면 덧붙이는 줄 없이 이름 안에서 강조합니다.
    await userEvent.clear(input);
    await userEvent.type(input, "ㅈㅇ");
    await expect(zeus.querySelector("mark")).toHaveTextContent("제우");
    await expect(zeus).not.toHaveTextContent("유물 ·");
  },
};

/** 정렬을 고르면 주소(?sort=)에 남고 순서가 바뀝니다. 기본은 받은 순서(시대순)입니다. */
export const SortByName: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sort = within(canvas.getByRole("group", { name: "정렬" }));
    await expect(sort.getByRole("button", { name: "시대순" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await userEvent.click(sort.getByRole("button", { name: "이름순" }));
    await expect(window.location.search).toContain("sort=name");
    // 가나다순이면 맨 앞이 '샹고'입니다(스토리의 자료 기준).
    const [first] = canvas.getAllByRole("link");
    await expect(first).toHaveTextContent(/샹고/);
  },
};

/** 띄어쓰기를 지우지 않습니다. (검색어는 주소에 그대로 남고, 입력창이 주소를 다시 읽음) */
export const KeepsSpaces: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("searchbox");
    await userEvent.type(input, "신들의 왕");
    await expect(input).toHaveValue("신들의 왕");
    await expect(canvas.getByRole("link", { name: /^제우스/ })).toBeVisible();
  },
};

/** 맞는 신이 없을 때의 안내 */
export const NoResult: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("searchbox"), "없는 신");
    await expect(canvas.getByText(/찾는 신이 없습니다/)).toBeVisible();
  },
};

/** 분류로 거릅니다. 각 버튼의 개수는 다른 거르기를 적용한 상태에서 셉니다. */
export const FilterByKind: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const kinds = canvas.getByRole("group", { name: "분류로 거르기" });
    await userEvent.click(within(kinds).getByRole("button", { name: /^영웅/ }));
    await expect(canvas.getByText("신과 인물 1명")).toBeVisible();
    await expect(canvas.getByRole("link", { name: /^헤라클레스/ })).toBeVisible();
    const continents = canvas.getByRole("group", { name: "대륙으로 거르기" });
    await expect(within(continents).getByRole("button", { name: /^유럽/ })).toHaveAccessibleName(
      /유럽 1/,
    );
  },
};
