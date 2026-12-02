import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PORTAL_SESSION_KEY, resolvePortalLogin, savePortalSession } from "@/roles/shared/features/roles/mock-login";
import TopNav, { resolveMemberNavigationTitle } from "@/roles/shared/components/layout/TopNav";
import MemberSectionTabs from "./MemberSectionTabs";
import { activeMemberNavItem, MEMBER_NAV_SECTIONS } from "./member-nav";
import Sidebar from "./Sidebar";

const push = vi.fn();
let pathname = "/member/dashboard";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push }),
}));

describe("member shell", () => {
  beforeEach(() => {
    push.mockReset();
    pathname = "/member/dashboard";
    window.localStorage.clear();
    savePortalSession(resolvePortalLogin("ภ.12345", "2323").session);
  });

  afterEach(cleanup);

  it("shows a compact member page title without breadcrumbs or role disclosure", async () => {
    render(<TopNav />);

    expect(screen.queryByPlaceholderText("ค้นหา...")).toBeNull();
    expect(screen.queryByText(/Student|ผู้เข้ารับการฝึกอบรม|บทบาท/)).toBeNull();
    const topBar = screen.getByRole("banner");
    expect(within(topBar).getByRole("heading", { level: 1, name: "ภาพรวม" }).className).toContain("font-semibold");
    expect(within(topBar).queryByRole("link", { name: "หน้าหลัก" })).toBeNull();
    expect(topBar.className).toContain("bg-card");
    expect(topBar.className).not.toContain("glass-panel");
    expect(topBar.className).toContain("left-14");
    expect(topBar.className).toContain("width-before-scroll-bar");
    expect(topBar.className).toContain("h-14");
    expect(topBar.className).toContain("justify-between");
    expect(topBar.className).toContain("px-4");
    expect(within(topBar).getByRole("group", { name: "การทำงานของผู้ใช้" }).className).toContain("shrink-0");

    fireEvent.click(screen.getByRole("button", { name: "ศูนย์ช่วยเหลือ" }));
    expect(push).toHaveBeenCalledWith("/member/help");

    const notificationButton = screen.getByRole("button", { name: /การแจ้งเตือน/ });
    const helpButton = screen.getByRole("button", { name: "ศูนย์ช่วยเหลือ" });
    const accountButton = screen.getByRole("button", { name: /เมนูบัญชีผู้ใช้ของ/ });
    for (const control of [notificationButton, helpButton, accountButton]) {
      expect(control.className).toContain("h-11");
      expect(control.className).not.toContain("sm:h-10");
      expect(control.className).not.toContain("sm:w-10");
    }

    fireEvent.pointerDown(accountButton, { button: 0, ctrlKey: false });
    for (const menuItem of await screen.findAllByRole("menuitem")) {
      expect(menuItem.className).toContain("min-h-11");
    }
    fireEvent.click(await screen.findByRole("menuitem", { name: /Pharmacist Profile/ }));
    expect(push).toHaveBeenCalledWith("/member/passport");

    fireEvent.pointerDown(screen.getByRole("button", { name: /เมนูบัญชีผู้ใช้ของ/ }), { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole("menuitem", { name: /การตั้งค่าบัญชี/ }));
    expect(push).toHaveBeenCalledWith("/member/settings");

    fireEvent.pointerDown(screen.getByRole("button", { name: /เมนูบัญชีผู้ใช้ของ/ }), { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole("menuitem", { name: /ออกจากระบบ/ }));
    await waitFor(() => expect(window.localStorage.getItem(PORTAL_SESSION_KEY)).toBeNull());
    expect(push).toHaveBeenCalledWith("/");
  });

  it.each([
    ["/member/dashboard", "ภาพรวม"],
    ["/member/students", "Pharmacist Profile"],
    ["/member/schedule", "ตารางเรียน"],
    ["/member/registration", "สถานะการลงทะเบียน"],
    ["/member/registration/courses", "ลงทะเบียนเรียน"],
    ["/member/results", "ผลการเรียน / สอบระหว่างเรียน"],
    ["/member/credit-bank", "Credit Bank"],
    ["/member/certificates", "Certificate"],
    ["/member/activity-transcript", "Activity Transcript"],
    ["/member/finance", "การเงิน / ใบเสร็จ"],
    ["/member/finance/channels", "ช่องทางการชำระเงิน"],
    ["/member/requests", "คำร้อง / คำขอ"],
    ["/member/research", "ค้นหางานวิจัยและบทความวิชาการ"],
    ["/member/admission", "สมัครสอบอนุมัติ / สถานะการสมัคร"],
    ["/member/apply", "สมัครเข้ารับการฝึกอบรม / สมัครสอบ"],
    ["/member/apply/training", "สมัครเข้ารับการฝึกอบรม"],
    ["/member/apply/study", "หลักสูตรระยะสั้น (4 เดือน)"],
    ["/member/apply/diploma", "หลักสูตรชั้นสูง (1 ปี)"],
    ["/member/apply/board", "หลักสูตรวุฒิบัตรฯ (4 ปี)"],
    ["/member/passport", "Pharmacist Profile"],
    ["/member/cpd", "ระบบสะสมหน่วยกิตการศึกษาต่อเนื่อง (CPD)"],
    ["/member/pathway", "เส้นทางการศึกษา (Learning Pathway)"],
    ["/member/news", "ข่าวสารและประกาศ"],
    ["/member/notifications", "การแจ้งเตือน"],
    ["/member/help", "ศูนย์ช่วยเหลือ"],
    ["/member/settings", "การตั้งค่า"],
    ["/member/programs", "หลักสูตรและรายวิชา"],
    ["/member/programs/by-college", "รายการแยกตามวิทยาลัย"],
    ["/member/programs/all", "รายวิชาและหลักสูตรระยะสั้น"],
  ])("maps %s to its member navigation title", (route, title) => {
    expect(resolveMemberNavigationTitle(route)).toBe(title);
  });

  it("uses the closest member context for dynamic routes and a neutral fallback", () => {
    expect(resolveMemberNavigationTitle("/member/requests/REQ-2569-001")).toBe("คำร้อง / คำขอ");
    expect(resolveMemberNavigationTitle("/member/programs/all/course-001/")).toBe("รายวิชาและหลักสูตรระยะสั้น");
    expect(resolveMemberNavigationTitle("/member/future-feature")).toBe("พื้นที่สมาชิก");
  });

  it("preserves the existing admin breadcrumb on an opaque top bar", () => {
    pathname = "/admin/dashboard";
    render(<TopNav />);

    const topBar = screen.getByRole("banner");
    expect(topBar.className).toContain("bg-card");
    expect(topBar.className).not.toContain("glass-panel");
    expect(within(topBar).getByRole("link", { name: "แอดมิน" })).toBeTruthy();
    expect(within(topBar).getByText("ภาพรวม")).toBeTruthy();
    for (const control of [
      within(topBar).getByRole("button", { name: /การแจ้งเตือน/ }),
      within(topBar).getByRole("button", { name: "ศูนย์ช่วยเหลือ" }),
      within(topBar).getByRole("button", { name: /เมนูบัญชีผู้ใช้ของ/ }),
    ]) {
      expect(control.className).toContain("h-11");
      expect(control.className).not.toContain("sm:h-10");
      expect(control.className).not.toContain("sm:w-10");
    }
  });

  it.each([
    ["/member/apply", "apply"], ["/member/apply/board", "apply"], ["/member/apply/approval", "apply"], ["/member/applications/APP-1", "applications"], ["/member/admission", "apply"],
    ["/member/programs/all", "registration"], ["/member/registration/courses", "registration"], ["/member/registration", "registration"],
    ["/member/schedule", "learning"], ["/member/credit-bank", "learning"], ["/member/pathway", "learning"],
    ["/member/passport", "member"], ["/member/membership", "member"], ["/member/activity-transcript", "member"],
    ["/member/finance/channels", "finance"], ["/member/payments", "finance"],
    ["/member/dashboard", "dashboard"], ["/member/requests", "requests"],
  ] as const)("groups %s under one sidebar button (%s)", (path, id) => {
    expect(activeMemberNavItem(path)?.id).toBe(id);
  });

  it("highlights one sidebar button and switches pages inside the group with tabs", () => {
    pathname = "/member/registration";
    render(<><Sidebar /><MemberSectionTabs /></>);
    const sidebar = screen.getAllByRole("navigation", { name: "เมนูสมาชิก" })[0];
    expect(within(sidebar).getByRole("link", { name: "ลงทะเบียนเรียน" }).getAttribute("aria-current")).toBe("page");
    expect(within(sidebar).getByRole("link", { name: "การสมัคร" }).getAttribute("aria-current")).toBeNull();
    const tabs = screen.getByRole("navigation", { name: "หน้าในหมวด ลงทะเบียนเรียน" });
    expect(within(tabs).getAllByRole("link").map((link) => link.textContent)).toEqual(["หลักสูตรและรายวิชา", "ลงทะเบียนเรียน", "สถานะการลงทะเบียน"]);
    // หน้าสถานะ (exact) ไม่ทับหน้าลงทะเบียนรายวิชา
    expect(within(tabs).getByRole("link", { name: "สถานะการลงทะเบียน" }).getAttribute("aria-current")).toBe("page");
    expect(within(tabs).getByRole("link", { name: "ลงทะเบียนเรียน" }).getAttribute("aria-current")).toBeNull();
  });

  it.each(["/member/requests", "/member/apply", "/member/apply/training", "/member/apply/approval"])("shows no tabs on %s", (path) => {
    pathname = path;
    render(<MemberSectionTabs />);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("keeps notification actions at least 44px tall", async () => {
    render(<TopNav />);

    fireEvent.pointerDown(screen.getByRole("button", { name: /การแจ้งเตือน/ }), { button: 0, ctrlKey: false });
    expect((await screen.findByRole("menuitem", { name: "ดูการแจ้งเตือนทั้งหมด" })).className)
      .toContain("min-h-11");
    expect(screen.getByRole("menuitem", { name: "ทำเครื่องหมายทั้งหมดว่าอ่านแล้ว" }).className)
      .toContain("min-h-11");
  });

  it("keeps the sidebar focused on navigation and closes the mobile menu after navigation", async () => {
    render(<Sidebar />);

    expect(screen.queryByRole("link", { name: /ข้อมูลของฉัน/ })).toBeNull();
    // หน้าในหมวดเดียวกันรวมเป็นปุ่มเดียว (18 หน้า → 8 ปุ่ม) แล้วสลับหน้าด้วยแท็บ
    const sidebar = screen.getAllByRole("navigation", { name: "เมนูสมาชิก" })[0];
    expect(within(sidebar).getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["dashboardภาพรวม", "/member/dashboard"],
      ["badgeข้อมูลสมาชิก", "/member/passport"],
      ["edit_documentการสมัคร", "/member/apply"],
      ["assignmentใบสมัครของฉัน", "/member/applications"],
      ["library_addลงทะเบียนเรียน", "/member/registration/courses"],
      ["schoolการเรียน", "/member/schedule"],
      ["paymentsการเงิน", "/member/finance"],
      ["descriptionคำร้อง / คำขอ", "/member/requests"],
    ]);
    // ทุกหน้าเดิมยังเข้าถึงได้ผ่านแท็บของหมวด
    expect(MEMBER_NAV_SECTIONS.flatMap((section) => section.items.flatMap((item) => item.pages)).length).toBe(18);
    expect(screen.queryByText(/ผู้เข้ารับการฝึกอบรม|Student|บทบาท/)).toBeNull();
    expect(screen.queryByRole("button", { name: "ออกจากระบบ" })).toBeNull();
    const memberNavigations = screen.getAllByRole("navigation", { name: "เมนูสมาชิก" });
    expect(memberNavigations).toHaveLength(1);
    expect(memberNavigations[0].closest("aside")?.className).toContain("bg-sidebar");
    expect(memberNavigations[0].querySelector("a")?.className).toContain("text-sm");

    fireEvent.click(screen.getByRole("button", { name: "เปิดเมนูหลัก" }));
    const mobileMenu = await screen.findByRole("dialog");
    expect(mobileMenu.className).toContain("bg-sidebar");
    expect(within(mobileMenu).getByRole("navigation", { name: "เมนูสมาชิก" })).toBeTruthy();
    expect(within(mobileMenu).getByRole("button", { name: "ปิดเมนูหลัก" }).className).toContain("h-11");
    expect(within(mobileMenu).getByText("PCOR")).toBeTruthy();
    expect(within(mobileMenu).getByText("Pharmacy College Online Registry")).toBeTruthy();
    const dashboardLink = within(mobileMenu).getByRole("link", { name: /Pharmacy College Online Registry/ });
    dashboardLink.addEventListener("click", (event) => event.preventDefault(), { once: true });
    fireEvent.click(dashboardLink);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
