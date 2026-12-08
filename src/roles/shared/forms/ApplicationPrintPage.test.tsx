import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createDraftApplication } from "@/domain/applications/catalog";
import type { ApplicationActor } from "@/domain/applications/model";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { programOfferings } from "@/roles/shared/features/admissions/program-offerings";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";
import { ApplicationPrintPage } from "./ApplicationPrintPage";

const owner: ApplicationActor = { userId: "applicant-owner", userName: "ผู้สมัคร", role: "student", organisationId: ORGANISATIONS.siriraj.id };
const application = createDraftApplication({
  id: "APP-PRINT-123", kind: "entrance_exam",
  offering: programOfferings.find((item) => item.admissionMethod === "entrance_exam")!,
  profile: currentApplicantProfile(), actor: owner, at: "2026-12-08T00:00:00.000Z",
});
let actor = owner;

vi.mock("@/roles/president/president-access", () => ({ usePresidentAccess: () => ({ assignment: null }) }));
vi.mock("./use-applications", () => ({
  useApplicationActor: () => actor,
  useApplications: () => ({ applications: [application], isReady: true }),
}));

afterEach(cleanup);

it("อนุญาตเฉพาะเจ้าของใบสมัครให้เปิด PDF ฉบับร่าง", () => {
  actor = owner;
  render(<ApplicationPrintPage id={application.id} />);
  expect(screen.getByRole("button", { name: "ดาวน์โหลด PDF รวมเอกสารแนบ" })).toBeTruthy();
});

it("เปิดลิงก์พิมพ์โดยตรงไม่ได้เมื่อเป็นผู้สมัครคนอื่นหรือเจ้าหน้าที่นอกสังกัด", () => {
  actor = { ...owner, userId: "another-student" };
  const { rerender } = render(<ApplicationPrintPage id={application.id} />);
  expect(screen.getByText("ไม่พบใบสมัคร หรือไม่มีสิทธิ์เปิดดู")).toBeTruthy();
  actor = { ...owner, role: "institution_admin", organisationId: ORGANISATIONS.communityCollege.id };
  rerender(<ApplicationPrintPage id={application.id} />);
  expect(screen.getByText("ไม่พบใบสมัคร หรือไม่มีสิทธิ์เปิดดู")).toBeTruthy();
});
