import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { createDraftApplication } from "@/domain/applications/catalog";
import { programKindOf, type Application, type ApplicationActor, type ApplicationStatus } from "@/domain/applications/model";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { programOfferings } from "@/roles/shared/features/admissions/program-offerings";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";
import { ApplicationReviewPage } from "./ApplicationReviewPage";

const student: ApplicationActor = { userId: "s", userName: "ผู้สมัคร", role: "student", organisationId: ORGANISATIONS.siriraj.id };
const staff: ApplicationActor = { userId: "o", userName: "เจ้าหน้าที่", role: "royal_college_staff", organisationId: ORGANISATIONS.royalCollege.id };
const advanced = programOfferings.find((item) => item.id.startsWith("advanced:"))!;
const board = programOfferings.find((item) => item.id === "board:วภท.")!;

function application(id: string, offering: typeof advanced, updatedAt: string): Application {
  const draft = createDraftApplication({ id, kind: "entrance_exam", offering, profile: currentApplicantProfile(), actor: student, at: "2026-12-01T00:00:00.000Z" });
  return { ...draft, status: "enrolled", updatedAt };
}
const older = application("APP-OLD", board, "2026-12-02T00:00:00.000Z");
// ประวัติรุ่นเก่าใช้รหัสสถานะที่เลิกใช้แล้ว เคยทำให้ทั้งหน้าพังตอนกดเปิด
older.history.push({ at: "2026-12-02T00:00:00.000Z", actorId: "x", actorName: "x", actorRole: "institution_admin", action: "propose_president", to: "president_review" as ApplicationStatus });
const newer = application("APP-NEW", advanced, "2026-12-20T00:00:00.000Z");

vi.mock("@/roles/shared/features/roles/use-portal-session", () => ({
  usePortalSession: () => ({ isReady: true, session: { role: "royal_college_staff", userId: "o", displayName: "เจ้าหน้าที่", organisation: ORGANISATIONS.royalCollege, resourceScopes: ["staff:central"], signedInAt: "" } }),
}));
vi.mock("./use-applications", async (load) => ({
  ...await load<typeof import("./use-applications")>(),
  useApplicationActor: () => staff,
  useApplications: () => ({ applications: [older, newer], isReady: true, save: vi.fn(), update: vi.fn() }),
}));

afterEach(cleanup);
const rows = () => within(screen.getByRole("region", { name: "รายการใบสมัคร" }).querySelector("ul")!).getAllByRole("button");

it("เรียงใบที่มีความเคลื่อนไหวล่าสุดไว้บนสุด และกรองตามประเภทหลักสูตร", () => {
  render(<ApplicationReviewPage title="ใบสมัคร" description="" />);
  expect(rows().map((row) => /APP-(NEW|OLD)/.exec(row.textContent!)![0])).toEqual(["APP-NEW", "APP-OLD"]);
  fireEvent.change(screen.getByLabelText("ประเภทหลักสูตร"), { target: { value: "residency" } });
  expect(rows()).toHaveLength(1);
  expect(rows()[0]!.textContent).toContain("Residency");
});

it("ค้นหาจากเลขที่ใบสมัคร เรียงเก่าสุด และบอกเมื่อไม่พบ", () => {
  render(<ApplicationReviewPage title="ใบสมัคร" description="" />);
  fireEvent.change(screen.getByLabelText("เรียง"), { target: { value: "oldest" } });
  expect(rows()[0]!.textContent).toContain("APP-OLD");
  const search = screen.getByLabelText("ค้นหาใบสมัคร");
  fireEvent.change(search, { target: { value: "app-new" } });
  expect(rows()).toHaveLength(1);
  fireEvent.change(search, { target: { value: "ไม่มีใบนี้" } });
  expect(screen.getByText("ไม่พบใบสมัครที่ตรงเงื่อนไข")).toBeTruthy();
});

it("เปิดใบล่าสุดให้ตั้งแต่แรก และไม่สลับไปใบอื่นเองเมื่อถูกกรองออก", () => {
  render(<ApplicationReviewPage title="ใบสมัคร" description="" />);
  expect(screen.getByRole("region", { name: "รายละเอียดใบสมัคร" }).textContent).toContain("APP-NEW");
  fireEvent.change(screen.getByLabelText("ค้นหาใบสมัคร"), { target: { value: "app-old" } });
  expect(screen.queryByRole("region", { name: "รายละเอียดใบสมัคร" })).toBeNull();
});

it("เปิดใบสมัครที่ประวัติมีรหัสสถานะรุ่นเก่าได้", () => {
  render(<ApplicationReviewPage title="ใบสมัคร" description="" />);
  fireEvent.click(rows()[1]!);
  fireEvent.mouseDown(screen.getByRole("tab", { name: "ประวัติการดำเนินการ" }));
  expect(screen.getByRole("region", { name: "รายละเอียดใบสมัคร" }).textContent).toContain("propose_president → รอประธานวิทยาลัยพิจารณา");
});

it("แยกประเภทหลักสูตรของใบสมัครครบ 5 แบบ", () => {
  const kind = (value: Pick<Application, "kind" | "offeringId" | "context">) => programKindOf(value);
  expect(kind({ kind: "study", offeringId: "board:CIPT", context: { creditBank: true } })).toBe("credit_bank");
  expect(kind({ kind: "study", offeringId: "cpe:x", context: { creditBank: false } })).toBe("cpe");
  expect(kind(newer)).toBe("higher_diploma");
  expect(kind(older)).toBe("residency");
  expect(kind({ kind: "approval_exam", offeringId: "x", context: {} })).toBe("approval_exam");
});
