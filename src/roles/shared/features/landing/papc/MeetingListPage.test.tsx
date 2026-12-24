import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MeetingListPage } from "./MeetingListPage";
import { OfficeMeetingsSection } from "./OfficeMeetingsSection";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-24T05:00:00Z"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("meetings", () => {
  it("lists every meeting latest first and marks the finished one", () => {
    render(<MeetingListPage />);
    const rows = screen.getAllByRole("article");
    expect(rows).toHaveLength(5);
    expect(rows[0]!.textContent).toContain("หนังสืออนุมัติ");
    expect(rows.filter((row) => row.textContent?.includes("(จบแล้ว)"))).toHaveLength(1);
  });

  it("searches by title", () => {
    render(<MeetingListPage />);
    const search = (value: string) => {
      fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
      fireEvent.submit(screen.getByRole("search"));
    };
    search("เชิงปฏิบัติการ");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    search("ไม่มีงานนี้");
    expect(screen.getByText("ไม่พบงานประชุมที่ค้นหา")).toBeTruthy();
  });

  it("filters by category together with the search", () => {
    render(<MeetingListPage />);
    fireEvent.click(screen.getByRole("button", { name: "การฝึกอบรม" }));
    expect(screen.getAllByRole("article")).toHaveLength(3);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "เชิงปฏิบัติการ" } });
    fireEvent.submit(screen.getByRole("search"));
    expect(screen.getAllByRole("article")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "การสอบ" }));
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  it("shows only the next three unfinished meetings on the home page", () => {
    render(<OfficeMeetingsSection />);
    const rows = screen.getAllByRole("article");
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByRole("link").textContent).toContain("เภสัชพันธุศาสตร์");
    expect(rows.some((row) => row.textContent?.includes("เชิงปฏิบัติการ"))).toBe(false);
  });
});
