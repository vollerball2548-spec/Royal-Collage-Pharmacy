import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { MockDbProvider } from "@/providers/mock-db-provider";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";
import { PORTAL_SESSION_KEY } from "@/roles/shared/features/roles/mock-login";

import AdmissionExamResultsPage from "./AdmissionExamResultsPage";
import AdmissionExamRoundsPage from "./AdmissionExamRoundsPage";

const exampleRoundTitle = "การสอบคัดเลือกเข้าศึกษา รอบตัวอย่าง 2569";

afterEach(cleanup);

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem(PORTAL_SESSION_KEY, JSON.stringify({
    role: "institution_admin",
    displayName: "ภก. วิชาญ อัครเวช",
    signedInAt: "2026-09-21T01:00:00.000Z",
    userId: "institution-admin-001",
    organisation: ORGANISATIONS.siriraj,
    resourceScopes: ["institution:org-inst-siriraj"],
  }));
});

function renderWithDb(page: React.ReactNode) {
  return render(<MockDbProvider>{page}</MockDbProvider>);
}

// มติล่าสุด: เจ้าหน้าที่ราชวิทยาลัยเท่านั้นที่สร้าง/เปิด/ปิด/ลบรอบสอบและบันทึกผล — หน้าของสถาบันดูได้อย่างเดียว
describe("Institution admission exam pages are read-only", () => {
  it("lists its own exam rounds without create, open, close, cancel or delete controls", async () => {
    renderWithDb(<AdmissionExamRoundsPage />);
    await screen.findByRole("heading", { level: 1, name: "รอบสอบของสถาบัน" });

    expect(screen.getByText(exampleRoundTitle)).toBeTruthy();
    // ไม่มีปุ่มใดเลย = ไม่มีทางสร้าง เปิด ปิด ยกเลิก หรือลบรอบสอบจากหน้านี้
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("shows exam results without edit, publish or delete controls, and hides unpublished drafts", async () => {
    renderWithDb(<AdmissionExamResultsPage />);
    await screen.findByRole("heading", { level: 1, name: "ผลสอบของสถาบัน" });

    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("spinbutton")).toHaveLength(0);
    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
    // ผลตัวอย่างเป็นฉบับร่าง (ยังไม่ประกาศ) — สถาบันต้องไม่เห็นผล
    expect(screen.getByText("ยังไม่ประกาศ")).toBeTruthy();
    expect(screen.queryByText(/ผลสอบ: ผ่าน/)).toBeNull();
  });
});
