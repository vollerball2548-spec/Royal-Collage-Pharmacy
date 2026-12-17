import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearPortalSession, resolvePortalLogin, savePortalSession } from "@/roles/shared/features/roles/mock-login";
import { ROLE_ASSIGNMENT_STORAGE_KEY } from "@/roles/shared/features/roles/role-assignment-store";

import { useGradeReports, usePublicGradeAnnouncements } from "./use-grade-reports";

function signIn(account: string) {
  savePortalSession(resolvePortalLogin(account, "2222").session);
}

describe("grade-report browser hooks", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-08T00:00:00Z"));
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    vi.useRealTimers();
  });

  it("rechecks the current login and president appointment, then publishes to a public-only subscriber", async () => {
    signIn("institution");
    const privateView = renderHook(useGradeReports);
    const publicView = renderHook(usePublicGradeAnnouncements);
    const { createReport, certifyByPresident, publishReport } = privateView.result.current;
    await act(async () => {
      await createReport({
        title: "รายงานผลฝึกอบรม",
        academicYear: 2569,
        term: 1,
        rows: [
          { studentId: "ID-S", studentName: "คนที่ผ่าน", grade: "S" },
          { studentId: "ID-F", studentName: "คนที่ไม่ผ่าน", grade: "F" },
        ],
      });
    });
    const [{ id }] = privateView.result.current.reports;
    expect(publicView.result.current.announcements).toEqual([]);

    act(() => { signIn("officer"); });
    await expect(createReport({
      title: "คำสั่งเก่าหลังเปลี่ยนบัญชี", academicYear: 2569, term: 1, rows: [],
    })).rejects.toMatchObject({ code: "forbidden" });

    act(() => { signIn("president"); });
    expect(privateView.result.current.reports[0]?.status).toBe("submitted");
    // Change the underlying appointments without an event, so the hook still has its old view.
    window.localStorage.setItem(ROLE_ASSIGNMENT_STORAGE_KEY, "[]");
    await expect(certifyByPresident(id)).rejects.toMatchObject({ code: "not_found" });
    window.localStorage.removeItem(ROLE_ASSIGNMENT_STORAGE_KEY);
    await act(async () => { await certifyByPresident(id); });
    expect(publicView.result.current.announcements).toEqual([]);

    act(() => { signIn("officer"); });
    await act(async () => { await publishReport(id); });
    expect(publicView.result.current.announcements[0]?.passList).toEqual([{ studentName: "คนที่ผ่าน" }]);

    act(() => { clearPortalSession(); });
    expect(privateView.result.current.reports).toEqual([]);
    expect(publicView.result.current.announcements).toHaveLength(1);
  });
});
