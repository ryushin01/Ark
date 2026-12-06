import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AdminLoadingPage } from "./AdminLoadingPage";

describe("AdminLoadingPage", () => {
  it("불러오는 중임을 화면 낭독기가 읽는 상태 영역으로 알린다", () => {
    render(<AdminLoadingPage />);
    expect(screen.getByRole("status")).toHaveTextContent("불러오는 중");
  });
});
