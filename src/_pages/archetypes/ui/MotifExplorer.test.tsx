import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { MOTIFS, TRADITIONS } from "../model";
import { MotifExplorer } from "./MotifExplorer";

describe("MotifExplorer", () => {
  it("처음에는 창세만 보이고, 모티프를 고르면 그 모티프의 다섯 전통이 보인다", async () => {
    const user = userEvent.setup();
    render(<MotifExplorer motifs={MOTIFS} traditions={TRADITIONS} />);

    expect(screen.getByRole("button", { name: "창세" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { level: 2, name: "창세" })).toBeVisible();
    expect(screen.queryByRole("heading", { level: 2, name: "홍수" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "홍수" }));
    expect(screen.getByRole("button", { name: "홍수" })).toHaveAttribute("aria-pressed", "true");
    const flood = screen.getByRole("list", { name: "홍수 모티프를 전하는 전통들" });
    expect(within(flood).getAllByRole("listitem")).toHaveLength(5);
    expect(within(flood).getByRole("heading", { name: "데우칼리온과 퓌라" })).toBeVisible();
    expect(within(flood).getByRole("heading", { name: "마누와 물고기" })).toBeVisible();
  });

  it("각 전통에서 신화 계열 화면으로 이어지는 링크가 있다", () => {
    render(<MotifExplorer motifs={MOTIFS} traditions={TRADITIONS} />);
    const creation = screen.getByRole("list", { name: "창세 모티프를 전하는 전통들" });
    expect(within(creation).getByRole("link", { name: /그리스 신화 계열 보기/ })).toHaveAttribute(
      "href",
      "/pantheons/greek",
    );
    expect(
      within(creation).getByRole("link", { name: /한국 무속 신화 계열 보기/ }),
    ).toHaveAttribute("href", "/pantheons/korean");
    expect(
      within(creation).getByRole("link", { name: /메소포타미아 신화 계열 보기/ }),
    ).toHaveAttribute("href", "/pantheons/mesopotamian");
    expect(within(creation).getByRole("link", { name: /인도 신화 계열 보기/ })).toHaveAttribute(
      "href",
      "/pantheons/hindu",
    );
  });

  it("닮은 점과 다른 점을 함께 보여 준다", () => {
    render(<MotifExplorer motifs={MOTIFS} traditions={TRADITIONS} />);
    expect(screen.getByRole("heading", { name: "닮은 점" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "다른 점" })).toBeVisible();
  });
});
