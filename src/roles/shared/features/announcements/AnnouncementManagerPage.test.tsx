import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ANNOUNCEMENT_STORAGE_KEY } from "@/domain/announcements";
import { resolvePortalLogin, savePortalSession } from "@/roles/shared/features/roles/mock-login";

import { AnnouncementManagerPage } from "./AnnouncementManagerPage";

function signIn(identifier: string) {
  savePortalSession(resolvePortalLogin(identifier, "2222").session);
}

describe("announcement manager", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("lets royal college staff publish a new announcement to the public board", async () => {
    signIn("officer");
    render(<AnnouncementManagerPage />);

    expect(await screen.findByRole("heading", { name: "จัดการข่าวสารและประกาศ" })).toBeTruthy();
    expect(screen.getByText("เปิดรับสมัครผู้เข้ารับการฝึกอบรม สาขาเภสัชบำบัด รุ่นที่ 5/2569")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("ชื่อประกาศ"), { target: { value: "ประกาศทดสอบจากหลังบ้าน" } });
    fireEvent.change(screen.getByLabelText("หมวดหมู่"), { target: { value: "exam_results" } });
    fireEvent.change(screen.getByLabelText("วันที่เผยแพร่"), { target: { value: "2026-12-20" } });
    fireEvent.change(screen.getByLabelText("สรุปประกาศ"), { target: { value: "สรุปประกาศทดสอบ" } });
    fireEvent.click(screen.getByRole("button", { name: "เผยแพร่ประกาศ" }));

    await screen.findByText("เผยแพร่ประกาศใหม่เรียบร้อยแล้ว");
    expect(screen.getByText("ประกาศทดสอบจากหลังบ้าน")).toBeTruthy();
    const stored = JSON.parse(window.localStorage.getItem(ANNOUNCEMENT_STORAGE_KEY)!);
    expect(stored[0]).toMatchObject({ title: "ประกาศทดสอบจากหลังบ้าน", category: "exam_results" });
  });

  it("denies accounts outside the central royal college staff", async () => {
    signIn("student");
    render(<AnnouncementManagerPage />);

    expect(await screen.findByText(/เฉพาะเจ้าหน้าที่ราชวิทยาลัยส่วนกลาง/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "เผยแพร่ประกาศ" })).toBeNull();
  });
});
