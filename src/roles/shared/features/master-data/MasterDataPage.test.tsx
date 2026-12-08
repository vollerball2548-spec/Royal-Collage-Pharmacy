import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { seedMasterData } from "@/domain/master-data/seed";
import { MasterDataPage } from "./MasterDataPage";

vi.mock("@/roles/shared/features/roles/use-portal-session", () => ({
  usePortalSession: () => ({
    session: { userId: "staff-001", displayName: "เจ้าหน้าที่ทดสอบ", role: "royal_college_staff", organisation: { id: "org-royal-college" } },
  }),
}));
vi.mock("@/roles/shared/features/audit", () => ({
  useAuditLog: () => ({ appendEvent: () => ({ id: "audit-1" }) }),
  createAuditActorSnapshot: () => ({ userId: "staff-001", userName: "เจ้าหน้าที่ทดสอบ" }),
}));
const data = seedMasterData();
vi.mock("./use-master-data", () => ({ useMasterData: () => ({ data, isReady: true, save: async () => true }) }));

afterEach(cleanup);

/** checkbox ทุกตัวต้องมีชื่อที่ screen reader อ่านได้ และไม่ใช่ค่า default "on" */
function expectNamedCheckboxes() {
  const boxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
  expect(boxes.length).toBeGreaterThan(0);
  for (const box of boxes) {
    const name = box.getAttribute("aria-label") ?? box.closest("label")?.textContent ?? "";
    expect(name.trim(), box.outerHTML).not.toBe("");
    expect(name.trim()).not.toBe("on");
    // ห้ามมี <label> ซ้อน <label> — ทำให้ชื่อเพี้ยนและคลิกหัวข้อแล้วไปติ๊กกล่องแรก
    expect(box.closest("label")?.parentElement?.closest("label") ?? null).toBeNull();
  }
}

describe("Master Data page accessibility", () => {
  it("names every checkbox in the round editor (units, Credit Bank subjects, documents)", () => {
    render(<MasterDataPage />);
    fireEvent.change(screen.getByRole("combobox", { name: /เลือกหลักสูตร|สร้างรอบใหม่/ }), { target: { value: "board:CPAT" } });
    expectNamedCheckboxes();
    expect(screen.getByRole("checkbox", { name: /ภาวะผู้นำสำหรับงานเภสัชกรรม/ })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /CPAT-OFFICE.*ข้อมูลชั่วคราว/ })).toBeTruthy();
    expect(screen.getByRole("group", { name: "เอกสารที่รอบนี้บังคับเพิ่ม" })).toBeTruthy();
  });

  it("names the status and placeholder checkboxes in the unit editor", () => {
    render(<MasterDataPage />);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "สถาบัน / หน่วยงาน" }), { button: 0 });
    fireEvent.click(screen.getByRole("button", { name: "เพิ่มสถาบัน / หน่วยงาน" }));
    expectNamedCheckboxes();
    expect(screen.getByRole("checkbox", { name: "ใช้งานสถาบัน/หน่วยงานนี้" })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /เป็นข้อมูลชั่วคราว/ })).toBeTruthy();
  });

  it("shows the subjects pending review against the curriculum files", () => {
    render(<MasterDataPage />);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "รายวิชาย่อย (Credit Bank)" }), { button: 0 });
    // หลักสูตรระยะสั้น วภท. เป็น CPE แล้ว จึงไม่มีป้าย TODO รายวิชาต่อยอดค้าง
    expect(screen.queryByRole("note")).toBeNull();
    const pending = screen.getByRole("region", { name: "รายวิชารอตรวจสอบกับไฟล์หลักสูตร" });
    expect(pending.textContent).toContain("CIPT 401");
    expect(pending.textContent).toContain("candidate: วภอ 401");
    expect(pending.textContent).toContain("candidate: วภอ.401");
    expect(pending.textContent).toContain("(หลักสูตรระยะสั้น (ในหลักสูตรวุฒิบัตร).xlsx)");
    expect([screen.getAllByText("ยืนยันแล้ว").length, screen.getAllByText("นำเข้าจากไฟล์").length, screen.getAllByText("รอตรวจสอบ").length]).toEqual([7, 45, 45]);
    expect(screen.getByText(/SHA-256 7f6dd145668f16e1/)).toBeTruthy();
    // pending = ซ่อนจากหน้าสมัคร จนกว่าเจ้าหน้าที่ราชวิทยาลัยจะอนุญาต
    expect(screen.getAllByText("ซ่อนจากหน้าสมัคร")).toHaveLength(45);
    expect(screen.getAllByRole("button", { name: "อนุญาตให้ผู้สมัครเลือก (ใช้รหัสในระบบ)" })).toHaveLength(45);
  }, 15_000); // ตรวจชื่อที่เข้าถึงได้ของปุ่มครบทั้ง 45 รายการ อาจช้าเมื่อรันทดสอบพร้อมกัน
});
