import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import HomePage from "./page";

describe("public landing page", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows the royal college identity, vision, mission and login/register shortcuts", () => {
    render(<HomePage />);

    expect(screen.getAllByText(/ราชวิทยาลัยเภสัชกรรม/).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "วิสัยทัศน์" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "พันธกิจ" })).toBeTruthy();
    expect(screen.getAllByRole("link", { name: /เข้าสู่ระบบ/ }).some((link) => link.getAttribute("href") === "/login")).toBe(true);
    expect(screen.getAllByRole("link", { name: /สมัครสมาชิก/ }).some((link) => link.getAttribute("href") === "/admission")).toBe(true);
  });

  it("renders announcement categories from the public announcement board", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: "ข่าวสารและประกาศ" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "ประกาศรับสมัคร" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "ประกาศรายชื่อผู้มีสิทธิ์สอบ" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "ประกาศผลสอบ" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "ประกาศรับรองรายชื่อผู้ผ่านการฝึกอบรม" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "เอกสารดาวน์โหลด" })).toBeTruthy();
  });

  it("lists the education committee and all seven specialised colleges", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: /คณะกรรมการการศึกษาและวิทยาลัยเฉพาะทาง 7 แห่ง/ })).toBeTruthy();
    expect(screen.getByText("วิทยาลัยเภสัชบำบัดแห่งประเทศไทย")).toBeTruthy();
    expect(screen.getByText("วิทยาลัยเภสัชพันธุศาสตร์และเภสัชกรรมแม่นยำ")).toBeTruthy();
  });
});
