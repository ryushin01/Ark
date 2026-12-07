import { expect, userEvent, within } from "storybook/test";

import { GenealogyTree } from "./GenealogyTree";

import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Pages/Pantheon/GenealogyTree",
  component: GenealogyTree,
  parameters: { layout: "fullscreen" },
  // 실제 사이트는 첫 스크립트가 <html>에 js 클래스를 달고, 보기 방식 버튼은 그 클래스가 있을 때만 보입니다.
  // 스토리북에는 그 스크립트가 없으므로 스토리를 그리기 전에 달고, 끝나면(돌려준 함수) 뗍니다.
  beforeEach: () => {
    document.documentElement.classList.add("js");
    return () => document.documentElement.classList.remove("js");
  },
  args: {
    genealogy: {
      pantheonSlug: "norse",
      source: "스노리 스투를루손 「산문 에다」",
      roots: [
        {
          name: "로키",
          nameEn: "Loki",
          slug: "loki",
          unions: [
            {
              partner: { name: "앙그르보다", nameEn: "Angrboða", note: "거인" },
              children: [
                { name: "펜리르", nameEn: "Fenrir", slug: "fenrir" },
                { name: "요르문간드", nameEn: "Jörmungandr", slug: "jormungandr" },
                { name: "헬", nameEn: "Hel" },
              ],
            },
            {
              partner: { name: "스바딜파리", nameEn: "Svaðilfari", note: "거인의 말" },
              children: [{ name: "슬레이프니르", nameEn: "Sleipnir", slug: "sleipnir" }],
              note: "로키가 암말로 변해 낳았습니다",
            },
          ],
        },
      ],
    },
  },
} satisfies Meta<typeof GenealogyTree>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ‘─’ 뒤는 배우자, 들여 쓴 목록은 자식입니다. Ark에 있는 신은 링크입니다. */
export const Default: Story = {};

/** ‘나무로 보기’를 누르면 같은 계보를 세대가 오른쪽으로 흐르는 그림으로 보여 줍니다. 이름표에는 관계가 함께 읽힙니다. */
export const Diagram: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "나무로 보기" });
    await userEvent.click(button);
    await expect(button).toHaveAttribute("aria-pressed", "true");
    const tree = await canvas.findByRole("list", { name: "계보 나무" });
    // 로키, 배우자 둘, 자식 넷
    const items = within(tree).getAllByRole("listitem");
    await expect(items).toHaveLength(7);
    // 세 번째 이름표(로키 → 앙그르보다 → 펜리르)에는 관계가 함께 읽힙니다.
    await expect(items[2]).toHaveTextContent(/로키·앙그르보다의 자식: 펜리르/);
    await expect(within(tree).getByRole("link", { name: "슬레이프니르" })).toHaveAttribute(
      "href",
      "/figures/sleipnir",
    );
  },
};
