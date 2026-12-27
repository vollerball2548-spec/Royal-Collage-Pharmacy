import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { NEWS_ANNOUNCEMENTS } from "@/domain/announcements/seed-news";

import { NewsDetailPage } from "./NewsDetailPage";
import { NewsListPage } from "./NewsListPage";

const cards = () => within(screen.getByRole("region", { name: "รายการข่าว" })).queryAllByRole("link");

describe("news pages", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(cleanup);

  it("features the herbal story and lists the other five newest first", () => {
    render(<NewsListPage />);
    const featured = within(screen.getByRole("region", { name: "ข่าวเด่น" })).getByRole("link");
    expect(featured.getAttribute("href")).toBe("/news/herbal-news");
    expect(cards().map((card) => card.getAttribute("href"))).toEqual([
      "/news/pharmacotherapy-2027", "/news/thai-traditional-food", "/news/iesa-pharmacy-collaboration",
      "/news/pharmacist-training-2027", "/news/world-pharmacists-day-2026",
    ]);
  });

  it("filters by category, searches, and recovers from an empty result", () => {
    render(<NewsListPage />);
    fireEvent.click(screen.getByRole("button", { name: "ความรู้สุขภาพ" }));
    expect(cards()).toHaveLength(2);
    const search = screen.getByRole("searchbox", { name: "ค้นหาข่าว" });
    fireEvent.change(search, { target: { value: "ธาตุเจ้าเรือน" } });
    expect(cards()).toHaveLength(1);
    fireEvent.change(search, { target: { value: "ไม่มีคำนี้แน่นอน" } });
    expect(screen.getByText("ไม่พบข่าวที่ค้นหา")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "ดูข่าวทั้งหมด" }));
    expect(cards()).toHaveLength(5);
  });

  it("opens every story by slug with links, lists and related news", () => {
    for (const { slug, title } of NEWS_ANNOUNCEMENTS) {
      render(<NewsDetailPage id={slug!} />);
      expect(screen.getByRole("heading", { level: 1, name: title })).toBeTruthy();
      expect(within(screen.getByRole("region", { name: "ข่าวที่เกี่ยวข้อง" })).getAllByRole("link")).toHaveLength(3);
      cleanup();
    }
    render(<NewsDetailPage id="pharmacist-training-2027" />);
    expect(screen.getByRole("link", { name: /Awjq/ }).getAttribute("href")).toBe("http://go.cphcp.ac.th/Awjq");
    expect(screen.getAllByRole("list").some((list) => list.tagName === "OL" && list.children.length === 9)).toBe(true);
  });
});
