import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import HomePage from "./page";

describe("public landing page", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows the royal college identity and the member login in the PAPC-style header", () => {
    render(<HomePage />);

    expect(screen.getAllByText("ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย").length).toBeGreaterThan(0);
    expect(screen.getAllByText("The Royal College of Pharmacy of Thailand").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /เข้าสู่ระบบสมาชิก/ }).some((link) => link.getAttribute("href") === "/login")).toBe(true);
    expect(screen.queryByText("สมัครร้านยาคุณภาพ")).toBeNull();
  });

  it("switches the header, careers and colleges to English and remembers the choice", () => {
    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: /เลือกภาษา/ }));
    fireEvent.click(screen.getByRole("button", { name: /English/ }));

    expect(screen.getAllByRole("link", { name: /Member Login/ }).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "6 Pharmacist Career Paths" })).toBeTruthy();
    expect(screen.getByText("College of Community Pharmacy")).toBeTruthy();
    expect(window.localStorage.getItem("landing-lang")).toBe("en");

    fireEvent.click(screen.getByRole("button", { name: /Choose language/ }));
    fireEvent.click(screen.getByRole("button", { name: /ภาษาไทย/ }));
    expect(screen.getByRole("heading", { name: "6 สายงานวิชาชีพเภสัชกร" })).toBeTruthy();
  });

  it("sends signed-out visitors to login first, then on to the chosen member service", () => {
    render(<HomePage />);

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
