import { describe, expect, it } from "vitest";

import { applicationFileRefs, inStaffScope } from "@/domain/applications/attachments";
import { createDraftApplication } from "@/domain/applications/catalog";
import type { Application, ApplicationActor } from "@/domain/applications/model";
import { workQueue } from "@/domain/applications/work-queue";
import { canActOn, certifyCompletion, endorseCompletionReport, forwardCompletionReport, returnCompletionReport, proposeCompletionReport, submitCompletionReport } from "@/domain/applications/workflow";
import { programOfferings } from "@/roles/shared/features/admissions/program-offerings";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { REQUEST_CATALOG } from "@/roles/shared/features/requests/request-schema";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";
import { DEFAULT_ROLE_ASSIGNMENTS } from "@/roles/shared/features/roles/role-assignment";

import { COUNCIL_ACCOUNT, payeeFor, trainingGuideFor } from "./guide";

const at = "2026-12-01T03:00:00.000Z";
const actor = (role: ApplicationActor["role"], organisationId: string): ApplicationActor => ({ userId: role, userName: role, role, organisationId });
const student = actor("student", ORGANISATIONS.siriraj.id);
const royal = actor("royal_college_staff", ORGANISATIONS.royalCollege.id);
const chula = actor("institution_admin", ORGANISATIONS.chula.id);
const vpt = actor("institution_admin", ORGANISATIONS.therapeuticCollege.id);
const presidentTerm = DEFAULT_ROLE_ASSIGNMENTS.find((item) => item.id === "term-vpt-2569")!;
const president: ApplicationActor = { ...actor("president", ORGANISATIONS.therapeuticCollege.id), userId: presidentTerm.userId, presidentTerm };
const cipt = actor("institution_admin", ORGANISATIONS.industrialCollege.id);
const pdf = { name: "ประกาศ.pdf", size: 10, type: "application/pdf", uploadedAt: at, ref: "ref-announcement" };

function draft(offeringId: string, kind: Application["kind"] = "entrance_exam", roundFee?: number) {
  return createDraftApplication({
    id: "G-1", kind, offering: programOfferings.find((item) => item.id === offeringId)!, profile: currentApplicantProfile(), actor: student, at,
    institution: { id: ORGANISATIONS.chula.id, name: "จุฬาฯ" },
    ...(roundFee !== undefined ? { round: { id: "r", label: "รอบ", fee: roundFee } } : {}),
  });
}

describe("training guide (สไลด์ขั้นตอนการฝึกอบรม)", () => {
  it("sets residency tuition to 30,000 per term even when the round overrides the application fee", () => {
    expect(draft("board:วภท.").fees).toEqual({ application: 1_000, tuition: 30_000 });
    expect(draft("board:วภท.", "entrance_exam", 500).fees).toEqual({ application: 500, tuition: 30_000 });
    expect(draft("advanced:วภท.").fees.tuition).toBeUndefined();
  });

  it("names the payee only where the slides state one", () => {
    expect(payeeFor(draft("board:วภท."), "application_fee")).toBe(COUNCIL_ACCOUNT);
    expect(payeeFor(draft("advanced:วภท."), "application_fee")).toBeUndefined();
    expect(payeeFor(draft("advanced:วภท."), "tuition")).toBe(COUNCIL_ACCOUNT);
    expect(payeeFor(draft("board:CPPM"), "tuition")).toBeUndefined();
    expect(payeeFor({ kind: "study", offeringId: "short:x", institutionName: "ศิริราช" }, "application_fee")).toContain("ศิริราช");
    expect(payeeFor({ kind: "study", offeringId: "short:x" }, "membership")).toBeUndefined();
  });

  it("does not show pharmacotherapy guidance for other colleges' diploma or residency programs", () => {
    expect(trainingGuideFor("residency", "วภท.")).toBeDefined();
    expect(trainingGuideFor("residency", "CPPM")).toBeUndefined();
    expect(trainingGuideFor("cpe", "CIPT")).toBeDefined();
    expect(trainingGuideFor("approval_exam", "วภท.")).toBeUndefined();
  });

  it("lists the 11 completion documents, only the foreign-journal letter being optional", () => {
    const documents = REQUEST_CATALOG.find((item) => item.id === "board_completion")!.documents!;
    expect(documents).toHaveLength(11);
    expect(documents.filter((item) => !item.required).map((item) => item.id)).toEqual(["board-acceptance"]);
  });
});

describe("completion report: institution → college staff → president → college staff → royal college", () => {
  // ฝึกครบ 8 ภาคและสอบครบแล้ว (รายละเอียดทดสอบใน workflow.test.ts)
  const result = { decision: "passed" as const, at, by: "ผู้บันทึก" };
  const residency: Application = {
    ...draft("board:วภท."), status: "enrolled",
    termReports: Array.from({ length: 8 }, () => ({ courses: [], submittedAt: at, submittedBy: "สถาบัน", certifiedAt: at })),
    assessments: Object.fromEntries(["y1-written", "y1-oral", "y3-written", "y3-bedside", "y4-proposal", "y4-defense"].map((id) => [id, result])),
  };
  const study: Application = { ...residency, kind: "study" };

  it("enforces the order and the owner of each step", () => {
    for (const application of [residency, study]) {
      expect(canActOn(royal, application, "certify_completion")).toBe(false);
      expect(canActOn(vpt, application, "endorse_report")).toBe(false);
      expect(canActOn(cipt, application, "submit_report")).toBe(false);
      expect(canActOn(student, application, "submit_report")).toBe(false);

      expect(() => submitCompletionReport(application, chula, at, { startDate: "2022-07-01", endDate: "2026-06-30", confirmed: false })).toThrow();
      const submitted = submitCompletionReport(application, chula, at, { startDate: "2022-07-01", endDate: "2026-06-30", ...(application.kind === "study" ? { scores: { practice: 80, written: 70, practical: 70 } } : { confirmed: true }) });
      expect(canActOn(chula, submitted, "submit_report")).toBe(false);
      expect(canActOn(chula, submitted, "endorse_report")).toBe(false);
      expect(canActOn(cipt, submitted, "propose_report")).toBe(false);
      expect(canActOn(president, submitted, "endorse_report")).toBe(false);
      expect(canActOn(royal, submitted, "certify_completion")).toBe(false);
      expect(inStaffScope(submitted, vpt.role, vpt.organisationId)).toBe(true);
      expect(workQueue([submitted])[0].task).toBe("propose_report");

      const proposed = proposeCompletionReport(submitted, vpt, at);
      expect(workQueue([proposed])[0].task).toBe("endorse");
      expect(canActOn(vpt, proposed, "endorse_report")).toBe(false);
      expect(canActOn(president, submitted, "return_report")).toBe(false);
      const returned = returnCompletionReport(proposed, president, at, "ขอตรวจคะแนน");
      expect(returned).toMatchObject({ status: "enrolled", completionReport: undefined });
      expect(returned.history.at(-1)?.note).toMatch(/ขอตรวจคะแนน.*รายงานเดิม/);
      expect(workQueue([returned])[0].task).toBe("resubmit_report");
      expect(canActOn(chula, returned, "submit_report")).toBe(true);

      const certified = endorseCompletionReport(proposed, president, at);
      expect(canActOn(president, certified, "return_report")).toBe(false);
      expect(workQueue([certified])[0].task).toBe("forward");
      expect(canActOn(royal, certified, "certify_completion")).toBe(false);
      const endorsed = forwardCompletionReport(certified, vpt, at);
      expect(endorsed.status).toBe("enrolled");
      expect(workQueue([endorsed])[0].task).toBe("certify");
      expect(canActOn(vpt, endorsed, "certify_completion")).toBe(false);
      expect(() => certifyCompletion(endorsed, { meetingNo: " ", announcementNo: "1/2569", announcementFile: pdf }, royal, at)).toThrow(/ประชุม/);
      expect(() => certifyCompletion(endorsed, { meetingNo: "1/2569", announcementNo: " ", announcementFile: pdf }, royal, at)).toThrow(/เลขที่ประกาศ/);
      expect(() => certifyCompletion(endorsed, { meetingNo: "1/2569", announcementNo: "1/2569" }, royal, at)).toThrow(/แนบไฟล์/);
      expect(() => certifyCompletion(endorsed, { meetingNo: "1/2569", announcementNo: "1/2569", announcementFile: { ...pdf, name: "a.png", type: "image/png" } }, royal, at)).toThrow(/PDF/);

      const done = certifyCompletion(endorsed, { meetingNo: "1/2569", announcementNo: "1/2569", announcementFile: pdf }, royal, at);
      expect(done.status).toBe("completed");
      expect(applicationFileRefs(done).has(pdf.ref)).toBe(true);
    }
  });
});
