import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EServiceSection } from "@/roles/shared/features/landing/papc/EServiceSection";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";

import HomePage from "./page";
import TrainingPage from "./training/page";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), usePathname: () => "/" }));

describe("public landing page", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows the royal college identity and a disabled login button in the PAPC-style header", () => {
    render(<HomePage />);

    expect(screen.getAllByText("ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย").length).toBeGreaterThan(0);
    expect(screen.getAllByText("The Royal College of Pharmacy of Thailand").length).toBeGreaterThan(0);
    expect((screen.getByRole("button", { name: "เข้าสู่ระบบ" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("link", { name: /^เข้าสู่ระบบ/ })).toBeNull();
    expect(screen.queryByText("สมัครร้านยาคุณภาพ")).toBeNull();
  });

  it("offers Thai only, even when English was saved earlier", () => {
    window.localStorage.setItem("landing-lang", "en");
    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: /เลือกภาษา/ }));
    expect(screen.getByRole("button", { name: /ภาษาไทย Thai|ภาษาไทยThai/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /English/ })).toBeNull();
    expect(screen.getByRole("heading", { name: "6 สายงานวิชาชีพเภสัชกร" })).toBeTruthy();
  });

  it("uses the agreed menu wording, in order", () => {
    render(<HomePage />);
    const nav = within(screen.getByRole("navigation", { name: "เมนูหลัก" }));

    expect(nav.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["หน้าแรก", "/"],
      ["วิทยาลัย", "/#colleges"],
      ["งานบริการ", "/service"],
      ["งานประชุม", "/meeting"],
      ["ข่าวสาร", "/news"],
      ["กฎหมาย", "/laws"],
      ["ดาวน์โหลด", "/announcements"],
      ["ติดต่อ", "/contact"],
    ]);
  });

  it("shows nine colleges and links only the seven that have a site", () => {
    render(<HomePage />);
    const colleges = within(screen.getByRole("region", { name: "วิทยาลัยเฉพาะทาง" }));

    expect(colleges.getAllByRole("listitem")).toHaveLength(9);
    expect(colleges.getAllByRole("link")).toHaveLength(7);
  });

  it("underlines only home and colleges while scrolling the home page", () => {
    let reached: string[] = [];
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(99_999);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const at = reached.indexOf(this.id);
      return { top: at < 0 ? 9_999 : at - 100, left: 0, width: 0 } as DOMRect;
    });
    render(<HomePage />);
    const current = () => {
      fireEvent.scroll(window);
      return within(screen.getByRole("navigation", { name: "เมนูหลัก" })).getAllByRole("link").filter((a) => a.hasAttribute("aria-current")).map((a) => a.textContent);
    };

    expect(current()).toEqual(["หน้าแรก"]);
    reached = ["colleges"];
    expect(current()).toEqual(["วิทยาลัย"]);
    reached = ["colleges", "meetings"];
    expect(current()).toEqual(["หน้าแรก"]);
    reached = ["colleges", "meetings", "news"];
    expect(current()).toEqual(["หน้าแรก"]);
  });

  it("filters activities by type", () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-24T05:00:00Z")); // กิจกรรมที่จบแล้วไม่แสดง
    render(<HomePage />);
    const section = within(screen.getByRole("region", { name: "กิจกรรมราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" }));
    expect(section.getAllByRole("article")).toHaveLength(3);

    fireEvent.click(section.getByRole("button", { name: "การสอบ" }));
    expect(section.getAllByRole("article")).toHaveLength(2);

    fireEvent.click(section.getByRole("button", { name: "การประชุม" }));
    expect(section.getByText("ยังไม่มีกิจกรรมในหมวดนี้")).toBeTruthy();
    expect(section.getByRole("link", { name: "ดูทั้งหมด" }).getAttribute("href")).toBe("/meeting");
  });

  it("shows the five about topics and lists the committee without biographies", () => {
    render(<HomePage />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "ประวัติราชวิทยาลัย", "วิสัยทัศน์และพันธกิจ", "คณะกรรมการบริหาร", "ตราสัญลักษณ์", "วิทยาลัย",
    ]);

    fireEvent.click(tabs[2]!);
    expect(screen.getByRole("heading", { name: "ภก.ปรีชา พันธุ์ติเวช" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "ดูประวัติ" })).toBeNull();
  });

  it("gives the training menu a page", () => {
    render(<TrainingPage />);
    expect(screen.getByRole("heading", { name: "ฝึกอบรม", level: 1 })).toBeTruthy();
  });

  it("hides E-Service for now and leaves no link pointing at the hidden section", () => {
    const { container } = render(<HomePage />);

    expect(document.getElementById("e-service")).toBeNull();
    expect(container.querySelector('a[href="/#e-service"]')).toBeNull();
    expect(screen.getAllByRole("link", { name: "งานบริการ" })[0]!.getAttribute("href")).toBe("/service");
  });

  it("sends signed-out visitors to login first, then on to the chosen member service", () => {
    render(<LanguageProvider><EServiceSection /></LanguageProvider>);

    const registration = within(document.getElementById("e-service")!).getByRole("link", { name: /ลงทะเบียนเรียน/ });
    expect(registration.getAttribute("href")).toBe("/login?next=%2Fmember%2Fregistration%2Fcourses");
  });

  // หน้าแรกเปลี่ยนเป็นโครงแบบ PAPC แล้ว ข้อมูลในแต่ละส่วนยังเป็นของ PAPC — เปิดเทสต์สองตัวนี้คืนเมื่อใส่ข้อมูลราชวิทยาลัย
  it.skip("renders announcement categories from the public announcement board", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: "ข่าวสารและประกาศ" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "ประกาศรับสมัคร" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "ประกาศรายชื่อผู้มีสิทธิ์สอบ" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "ประกาศผลสอบ" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "ประกาศรับรองรายชื่อผู้ผ่านการฝึกอบรม" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "เอกสารดาวน์โหลด" })).toBeTruthy();
  });

  it.skip("lists the education committee and all seven specialised colleges", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: /คณะกรรมการการศึกษาและวิทยาลัยเฉพาะทาง 7 แห่ง/ })).toBeTruthy();
    expect(screen.getByText("วิทยาลัยเภสัชบำบัดแห่งประเทศไทย")).toBeTruthy();
    expect(screen.getByText("วิทยาลัยเภสัชพันธุศาสตร์และเภสัชกรรมแม่นยำ")).toBeTruthy();
  });
});
