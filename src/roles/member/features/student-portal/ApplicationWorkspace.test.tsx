import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createDraftApplication } from "@/domain/applications/catalog";
import type { Application, ApplicationActor } from "@/domain/applications/model";
import { programOfferings } from "@/roles/shared/features/admissions/program-offerings";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";

const actor: ApplicationActor = { userId: "member-1", userName: "ผู้สมัครทดสอบ", role: "student", organisationId: "org" };
const offering = programOfferings.find((item) => item.type === "short_course" && !item.creditBankEligible)!;
const initial = createDraftApplication({ id: "APP-T1", kind: "study", offering, profile: currentApplicantProfile(), actor, at: "2026-11-27T00:00:00.000Z" });

// store จำลอง: save แทนที่ใบสมัครและเปลี่ยน updatedAt เหมือน repository จริง
const store = vi.hoisted(() => ({ saves: 0 }));
vi.mock("@/roles/shared/forms/use-applications", () => ({
  useApplicationActor: () => actor,
  useMembership: () => ({ record: null, isActive: false, save: async () => {} }),
  useApplications: () => {
    const [applications, setApplications] = useState<Application[]>([initial]);
    const save = async (next: Application) => {
      store.saves += 1;
      setApplications((current) => current.map((item) => (item.id === next.id ? { ...next, updatedAt: `2026-11-27T00:00:0${store.saves}.000Z` } : item)));
      return true;
    };
    return { applications, isReady: true, error: null, save };
  },
}));

import ApplicationWorkspace from "./ApplicationWorkspace";

afterEach(cleanup);

describe("ApplicationWorkspace step navigation", () => {
  it("stays on the next step after 'ถัดไป' autosaves the draft", async () => {
    render(<ApplicationWorkspace id="APP-T1" />);
    fireEvent.change(screen.getByLabelText(/^ตำแหน่ง/), { target: { value: "เภสัชกรชำนาญการ" } });
    fireEvent.click(screen.getByRole("button", { name: "ถัดไป" }));
    await waitFor(() => expect(store.saves).toBe(1));
    // ขั้นที่ 2 = เอกสารประกอบ (มีช่องแนบรูปถ่าย) — ก่อนแก้ จะเด้งกลับขั้นข้อมูลผู้สมัคร
    await waitFor(() => expect(screen.getByRole("heading", { name: "เอกสารประกอบ" })).toBeTruthy());
    expect(screen.queryByLabelText(/^ตำแหน่ง/)).toBeNull();
  });
});
