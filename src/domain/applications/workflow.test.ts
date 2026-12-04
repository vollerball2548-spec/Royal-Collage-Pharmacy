import { describe, expect, it } from "vitest";

import { LocalApplicationRepository, LocalMembershipRepository, type KeyValueStore } from "@/data/applications/repository";
import { MockPaymentAdapter } from "@/data/payments/adapter";
import type { FormAnswers } from "@/domain/forms/schema";
import { programOfferings, type ProgramOffering } from "@/roles/shared/features/admissions/program-offerings";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";
import { createMembershipRecord, registerExtraordinary } from "@/roles/shared/features/membership/model";
import { checkedEvidenceItems } from "@/domain/forms/evaluate";
import { createDraftApplication, templateForApplication } from "./catalog";
import { creditRecordsFor, earnedCredits } from "./credit-records";
import { notificationFor, registryQueue } from "./follow-up";
import { workQueue } from "./work-queue";
import { demoFee } from "./demo-fees";
import type { Application, ApplicationActor, ApplicationKind } from "./model";
import {
  amountDue,
  approveEligibility,
  approveMembershipRegistration,
  certifyCompletion,
  endorseCompletionReport,
  forwardCompletionReport,
  presidentApprove,
  presidentReturn,
  proposeCompletionReport,
  proposeResult,
  proposeToPresident,
  certifyTermReport,
  recordAssessment,
  recordSelection,
  submitTermReport,
  submitCompletionReport,
  availableActions,
  canActOn,
  enroll,
  recordCouncilApproval,
  recordPayment,
  recordResult,
  reject,
  requestRevision,
  resubmit,
  reviseResult,
  reviewDocument,
  saveDraft,
  seatsLeft,
  setFee,
  submitApplication,
  verifyPayment,
} from "./workflow";

const at = "2026-11-25T03:00:00.000Z";
const applicant: ApplicationActor = { userId: "member-1", userName: "ภก.สมชาย ใจดี", role: "student", organisationId: ORGANISATIONS.siriraj.id };
const staff: ApplicationActor = { userId: "staff-001", userName: "เจ้าหน้าที่", role: "royal_college_staff", organisationId: ORGANISATIONS.royalCollege.id };
const chulaAdmin: ApplicationActor = { userId: "inst-chula", userName: "แอดมินจุฬาฯ", role: "institution_admin", organisationId: ORGANISATIONS.chula.id };
const sirirajAdmin: ApplicationActor = { userId: "inst-siriraj", userName: "แอดมินศิริราช", role: "institution_admin", organisationId: ORGANISATIONS.siriraj.id };
const vptCollege: ApplicationActor = { userId: "college-vpt", userName: "เจ้าหน้าที่วิทยาลัยเภสัชบำบัด", role: "institution_admin", organisationId: ORGANISATIONS.therapeuticCollege.id };
const ciptCollege: ApplicationActor = { userId: "college-cipt", userName: "เจ้าหน้าที่วิทยาลัยอุตสาหการ", role: "institution_admin", organisationId: ORGANISATIONS.industrialCollege.id };
const vptPresident: ApplicationActor = { userId: "president-vpt", userName: "ประธานวิทยาลัยเภสัชบำบัด", role: "president", organisationId: ORGANISATIONS.therapeuticCollege.id };
const royalPresident: ApplicationActor = { userId: "president-rpc", userName: "ประธานราชวิทยาลัย", role: "president", organisationId: ORGANISATIONS.royalCollege.id };
const file = { name: "doc.pdf", size: 100, type: "application/pdf", uploadedAt: at };
const adapter = new MockPaymentAdapter(() => at);
const byId = (id: string) => programOfferings.find((item) => item.id === id)!;

function draft(kind: ApplicationKind, offering: ProgramOffering, institution?: { id: string; name: string }) {
  return createDraftApplication({ id: `T-${kind}`, kind, offering, profile: currentApplicantProfile(), actor: applicant, at, institution });
}

/** กรอกส่วนที่ผู้สมัครต้องกรอกเองให้ครบ (ข้อมูลทดสอบ) */
function complete(application: Application): Application {
  const template = templateForApplication(application);
  const address = { HouseNo: "1", Subdistrict: "แขวง", District: "เขต", Province: "กรุงเทพมหานคร", PostalCode: "10100" };
  const answers: FormAnswers = { ...application.answers };
  for (const step of template.steps) {
    for (const field of step.fields) {
      if (field.type === "file") answers[field.id] = field.accept === "image" ? { ...file, name: "photo.jpg", type: "image/jpeg" } : file;
      if (field.type === "signature") answers[field.id] = { accepted: true, signedName: String(answers.fullName), signedAt: at, image: "data:image/png;base64,AA==" };
      if (field.type === "qualifications") {
        // ข้อแรกของวิทยาลัย แนบ PDF 1 ไฟล์ (คุณสมบัติทั่วไปตรวจจากทะเบียนสภาฯ)
        const college = field.sections.find((section) => section.id === "college");
        const chosen = college ? [college.items[0]] : [];
        answers[field.id] = Object.fromEntries(chosen.map((node) => [node.id, { file }]));
      }
    }
  }
  for (const prefix of ["workplace", "contact"]) for (const [key, value] of Object.entries(address)) answers[`${prefix}${key}`] = value;
  return saveDraft(application, template, answers, applicant, at);
}

async function pay(application: Application, hasActiveMembership = false) {
  const due = amountDue(application)!;
  const reference = `${application.id}-${due.purpose}`;
  const result = await adapter.charge({ reference, amount: due.amount!, description: due.purpose, method: "promptpay" });
  const paid = recordPayment(application, { ...result, reference, amount: due.amount! }, applicant, { hasActiveMembership });
  // สมัครตรง: ผ่านการตรวจและอนุมัติผู้สมัครให้ครบ (ขั้นย่อยทดสอบแยกใน describe("admission approval"))
  if (paid.kind === "study" && paid.status === "under_review") return admit(approveAllDocuments(paid), staff, at);
  return paid.status === "payment_review" ? verifyPayment(paid, staff, at) : paid;
}

const rawPay = async (application: Application, hasActiveMembership = false) => {
  const due = amountDue(application)!;
  const reference = `${application.id}-${due.purpose}`;
  const result = await adapter.charge({ reference, amount: due.amount!, description: due.purpose, method: "promptpay" });
  return recordPayment(application, { ...result, reference, amount: due.amount! }, applicant, { hasActiveMembership });
};

/** เสนอประธาน → ประธานอนุมัติ → เจ้าหน้าที่บันทึกผล (สอบคัดเลือก: ผ่านสัมภาษณ์กับสถาบันแล้ว) */
function admit(application: Application, actor: ApplicationActor, time: string) {
  const approved = presidentApprove(proposeToPresident(application, actor, time), royalPresident, time);
  if (application.kind === "study") return approveEligibility(approved, actor, time);
  const eligible = approveEligibility(approved, actor, time, { file, examDetails: "สอบ 15 ม.ค. 2570" });
  return application.kind === "entrance_exam" ? recordSelection(eligible, "passed", staff, time) : eligible;
}

function approveAllDocuments(application: Application) {
  return application.documents.reduce((current, document) => reviewDocument(current, document.documentId, "approved", staff, at), application);
}

describe("admission approval (Flowchart วิทยาลัย ข้อ 1)", () => {
  const standard = programOfferings.find((item) => item.type === "short_course" && !item.creditBankEligible)!;
  const creditBank = programOfferings.find((item) => item.type === "short_course" && item.creditBankEligible)!;
  it("study: documents → college president → staff record the result, then continues to the step decided at payment", async () => {
    const submitted = submitApplication(complete(draft("study", standard)), templateForApplication(draft("study", standard)), applicant, at);
    const paid = await rawPay(submitted);
    expect(paid).toMatchObject({ status: "under_review", paymentReview: { next: "enrolled", paidAt: at } });
    expect(amountDue(paid)).toBeUndefined();
    expect(() => proposeToPresident(paid, staff, at)).toThrow(/เอกสาร/);
    const checked = approveAllDocuments(paid);
    expect(() => proposeToPresident({ ...checked, payments: [] }, staff, at)).toThrow(/ชำระเงิน/);
    const proposed = proposeToPresident(checked, staff, at);
    expect(workQueue([proposed])[0].task).toBe("president");
    expect(canActOn(staff, proposed, "president_approve")).toBe(false);
    const approved = presidentApprove(proposed, royalPresident, at);
    expect(workQueue([approved])[0].task).toBe("record_approval");
    const enrolled = approveEligibility(approved, staff, at);
    expect(enrolled.status).toBe("enrolled");
    expect(enrolled.paymentReview).toBeUndefined();
    expect(notificationFor(approved, enrolled)?.to).toBe(String(enrolled.answers.email));
    // ใบที่ค้างอยู่ในขั้นตรวจการชำระแบบเดิม เข้าสู่การตรวจเอกสารโดยไม่ข้ามประธาน
    expect(verifyPayment({ ...paid, status: "payment_review" }, staff, at)).toMatchObject({ status: "under_review", paymentReview: { next: "enrolled" } });

    const cb = submitApplication(complete(draft("study", creditBank)), templateForApplication(draft("study", creditBank)), applicant, at);
    expect(admit(approveAllDocuments(await rawPay(cb)), staff, at).status).toBe("membership_pending");
  });

  it("president's questions send the application back to staff, who propose it again", async () => {
    const application = complete(draft("entrance_exam", byId("board:วภท."), { id: ORGANISATIONS.chula.id, name: ORGANISATIONS.chula.name }));
    const reviewing = approveAllDocuments(await rawPay(submitApplication(application, templateForApplication(application), applicant, at)));
    const proposed = proposeToPresident(reviewing, vptCollege, at);
    expect(canActOn(vptPresident, proposed, "president_approve")).toBe(true);
    expect(canActOn({ ...vptPresident, organisationId: ORGANISATIONS.industrialCollege.id }, proposed, "president_approve")).toBe(false);
    expect(() => presidentReturn(proposed, vptPresident, at, " ")).toThrow(/ข้อสอบถาม/);
    const returned = presidentReturn(proposed, vptPresident, at, "ขอคำชี้แจงประสบการณ์");
    expect(returned.status).toBe("under_review");
    const approved = presidentApprove(proposeToPresident(returned, vptCollege, at), vptPresident, at);
    expect(() => approveEligibility(approved, vptCollege, at)).toThrow(/ประกาศรายชื่อ/);
    expect(() => approveEligibility(approved, vptCollege, at, { file, examDetails: " " })).toThrow(/รายละเอียดการสอบ/);
    const eligible = approveEligibility(approved, vptCollege, at, { file, examDetails: "15 ม.ค. 2570" });
    expect(notificationFor(approved, eligible)?.body).toContain("15 ม.ค. 2570");
  });
});

describe("study: Short Course / Credit Bank", () => {
  const standard = programOfferings.find((item) => item.type === "short_course" && !item.creditBankEligible)!;
  const creditBank = programOfferings.find((item) => item.type === "short_course" && item.creditBankEligible)!;

  it("standard course: submit → pay → enrolled (no membership step)", async () => {
    const submitted = submitApplication(complete(draft("study", standard)), templateForApplication(draft("study", standard)), applicant, at);
    expect(submitted.status).toBe("awaiting_payment");
    expect((await pay(submitted)).status).toBe("enrolled");
  });

  it("credit bank: pay → extraordinary fee → royal staff approves registration → enrolled, unless already a member", async () => {
    const submitted = submitApplication(complete(draft("study", creditBank)), templateForApplication(draft("study", creditBank)), applicant, at);
    const paid = await pay(submitted);
    expect(paid.status).toBe("membership_pending");
    expect(amountDue(paid)).toEqual({ purpose: "membership", amount: 1000 });
    const member = createMembershipRecord(applicant.userId);
    expect(registryQueue([paid])).toEqual([expect.objectContaining({ target: "extraordinary", status: "awaiting_payment" })]);
    expect(() => approveMembershipRegistration(paid, member, "extraordinary", staff, at)).toThrow(/ชำระค่าสมาชิกไม่ครบ/);

    const feePaid = await pay(paid);
    expect(feePaid.status).toBe("membership_pending");
    expect(amountDue(feePaid)).toBeUndefined();
    expect(registryQueue([feePaid])[0].status).toBe("ready");
    expect(canActOn(vptCollege, feePaid, "approve_registration")).toBe(false);
    expect(() => approveMembershipRegistration(feePaid, member, "extraordinary", applicant, at)).toThrow(/สิทธิ์/);
    expect(() => approveMembershipRegistration(feePaid, member, "ordinary", staff, at)).toThrow(/ประเภทนี้/);

    const done = approveMembershipRegistration(feePaid, member, "extraordinary", staff, at);
    expect(done.member.status).toBe("extraordinary");
    expect(done.member.history.at(-1)).toMatchObject({ type: "registered_extraordinary", from: "none", to: "extraordinary", at, actor: { userId: staff.userId } });
    expect(done.application.status).toBe("enrolled");
    expect(done.application.history.at(-1)).toMatchObject({ action: "approve_registration", actorId: staff.userId, from: "membership_pending", to: "enrolled", at });
    expect(registryQueue([done.application])).toEqual([]);
    expect((await pay(submitted, true)).status).toBe("enrolled");
  });

  it("credit bank: the chosen subject becomes a credit record once enrolled, and earns credits on completion", async () => {
    const subject = { id: "subject:board:CPAT:CPAT201", code: "CPAT201", titleTh: "ความเป็นผู้ประกอบการ", credits: 18 };
    const base = { ...draft("study", creditBank), subject };
    const submitted = submitApplication(complete(base), templateForApplication(base), applicant, at);
    const feePaid = await pay(await pay(submitted));
    expect(creditRecordsFor([feePaid], applicant.userId)).toEqual([]); // ยังรอขึ้นทะเบียนวิสามัญ
    const enrolled = approveMembershipRegistration(feePaid, createMembershipRecord(applicant.userId), "extraordinary", staff, at).application;
    const [record] = creditRecordsFor([enrolled], applicant.userId);
    expect(record).toMatchObject({ applicationId: enrolled.id, status: "registered", subject, registeredAt: at });
    expect(earnedCredits([record])).toBe(0);
    expect(() => submitCompletionReport(enrolled, staff, at, { startDate: "2026-01-01", endDate: "2026-05-15", scores: { practice: 79, written: 70, practical: 70 } })).toThrow(/80/);
    const submittedReport = submitCompletionReport(enrolled, staff, at, { startDate: "2026-01-01", endDate: "2026-05-15", scores: { practice: 80, written: 70, practical: 70 } });
    const endorsed = endorseCompletionReport(proposeCompletionReport(submittedReport, staff, at), royalPresident, at);
    const done = certifyCompletion(forwardCompletionReport(endorsed, staff, at), { meetingNo: "1/2569", announcementNo: "ปร 1/2569", announcementFile: file }, staff, at);
    expect(creditRecordsFor([done], applicant.userId)[0]).toMatchObject({ status: "earned", earnedAt: at });
    expect(earnedCredits(creditRecordsFor([done], applicant.userId))).toBe(18);
    // CPE และใบสมัครของคนอื่นไม่สร้าง credit record
    expect(creditRecordsFor([done], "someone-else")).toEqual([]);
    expect(creditRecordsFor([{ ...done, context: { ...done.context, creditBank: false } }], applicant.userId)).toEqual([]);
  });

  it("refuses to submit an incomplete form", () => {
    expect(() => submitApplication(draft("study", standard), templateForApplication(draft("study", standard)), applicant, at)).toThrow(/ข้อมูลยังไม่ครบ/);
  });
});

describe("entrance exam: ป.ชั้นสูง / วุฒิบัตร", () => {
  const residency = byId("board:วภท.");
  const start = () => {
    const application = complete(draft("entrance_exam", residency, { id: ORGANISATIONS.chula.id, name: ORGANISATIONS.chula.name }));
    return submitApplication(application, templateForApplication(application), applicant, at);
  };

  it("uses the form's 1,000 THB fee and goes to review after payment", async () => {
    const submitted = start();
    expect(submitted.fees.application).toBe(1000);
    expect((await pay(submitted)).status).toBe("under_review");
  });

  it("needs every required document approved before announcing eligibility", async () => {
    const reviewing = await pay(start());
    expect(() => admit(reviewing, staff, at)).toThrow(/เอกสาร/);
    expect(admit(approveAllDocuments(reviewing), staff, at).status).toBe("eligible");
  });

  it("revision loop: staff flags a document, applicant re-uploads and resubmits", async () => {
    const reviewing = await pay(start());
    const flagged = reviewDocument(reviewing, "degree", "needs_revision", staff, at, "สำเนาไม่ชัด");
    const revision = requestRevision(flagged, staff, at, "แก้ไขสำเนาปริญญาบัตร");
    expect(revision.status).toBe("needs_revision");
    const template = templateForApplication(revision);
    expect(() => resubmit(revision, template, revision.answers, applicant, at)).toThrow(/แนบไฟล์ใหม่/);
    const back = resubmit(revision, template, { ...revision.answers, doc_degree: { ...file, uploadedAt: "2026-11-26T00:00:00.000Z" } }, applicant, at, "แนบฉบับใหม่แล้ว");
    expect(back.history.at(-1)?.note).toBe("แนบฉบับใหม่แล้ว");
    expect(back.status).toBe("under_review");
    expect(back.documents.find((document) => document.documentId === "degree")?.status).toBe("pending");
  });

  it("failed result closes the application and keeps the result in history", async () => {
    const eligible = admit(approveAllDocuments(await pay(start())), staff, at);
    const failed = recordResult(eligible, "failed", staff, at, "คะแนนไม่ถึงเกณฑ์");
    expect(failed.status).toBe("failed");
    expect(failed.examResult?.decision).toBe("failed");
    expect(failed.history.at(-1)).toMatchObject({ action: "record_result", to: "failed" });
    expect(availableActions(applicant, failed)).toEqual([]);
  });

  it("pass → enroll → tuition (30,000 preset, staff can change) → membership → enrolled", async () => {
    const passed = recordResult(admit(approveAllDocuments(await pay(start())), staff, at), "passed", staff, at);
    const waiting = enroll(passed, applicant, at);
    expect(waiting.status).toBe("awaiting_tuition");
    expect(amountDue(waiting)?.amount).toBe(30_000);
    const priced = setFee(passed, "tuition", 32_000, staff, at);
    const tuitionDue = enroll(priced, applicant, at);
    expect(amountDue(tuitionDue)?.amount).toBe(32_000);
    const member = await pay(tuitionDue);
    expect(member.status).toBe("membership_pending");
    const feePaid = await pay(member);
    expect(approveMembershipRegistration(feePaid, createMembershipRecord(applicant.userId), "extraordinary", staff, at).application.status).toBe("enrolled");
  });

  it("college staff review, approve and announce results for their own college only; institutions do not announce results", async () => {
    const reviewing = await pay(start());
    expect(canActOn(vptCollege, reviewing, "review_document")).toBe(true);
    expect(canActOn(ciptCollege, reviewing, "review_document")).toBe(false);
    const eligible = admit(approveAllDocuments(reviewing), vptCollege, at);
    expect(eligible.status).toBe("eligible");
    expect(canActOn(vptCollege, eligible, "record_result")).toBe(true);
    expect(canActOn(ciptCollege, eligible, "record_result")).toBe(false);
    expect(canActOn(chulaAdmin, eligible, "record_result")).toBe(false);
    expect(() => recordResult(eligible, "passed", chulaAdmin, at)).toThrow(/สิทธิ์/);
    expect(canActOn(staff, eligible, "record_result")).toBe(true);
    expect(canActOn(vptCollege, reviewing, "set_fee")).toBe(false);
  });

  it("revising a result needs a reason and keeps the earlier result", async () => {
    const eligible = admit(approveAllDocuments(await pay(start())), staff, at);
    const failed = recordResult(eligible, "failed", staff, at, "คะแนน 60");
    expect(() => reviseResult(failed, "passed", staff, at, " ")).toThrow(/เหตุผล/);
    expect(canActOn(chulaAdmin, failed, "revise_result")).toBe(false);
    const revised = reviseResult(failed, "passed", staff, at, "ตรวจคะแนนซ้ำ");
    expect(revised.status).toBe("passed");
    expect(revised.examResult?.revisions?.[0]).toMatchObject({ decision: "failed", note: "คะแนน 60", reason: "ตรวจคะแนนซ้ำ" });
    expect(revised.history.at(-1)).toMatchObject({ action: "revise_result", from: "failed", to: "passed" });
  });

  it("limits staff actions to the right people", async () => {
    const reviewing = await pay(start());
    expect(canActOn(chulaAdmin, reviewing, "review_document")).toBe(true);
    expect(canActOn(sirirajAdmin, reviewing, "review_document")).toBe(false);
    expect(canActOn({ ...applicant, userId: "someone-else" }, start(), "pay")).toBe(false);
    expect(canActOn(applicant, reviewing, "approve_eligibility")).toBe(false);
    expect(() => reject(reviewing, staff, at, " ")).toThrow(/เหตุผล/);
  });
});

describe("selection by the institution and training until completion (Flowchart ข้อ 1.2, 2.1–2.5)", () => {
  const residency = byId("board:วภท.");
  const approvedStudy = async () => {
    const standard = programOfferings.find((item) => item.type === "short_course" && !item.creditBankEligible)!;
    const reviewing = approveAllDocuments(await rawPay(submitApplication(complete(draft("study", standard)), templateForApplication(draft("study", standard)), applicant, at)));
    return presidentApprove(proposeToPresident(reviewing, staff, at), royalPresident, at);
  };

  it("short course: an optional selection exam decides who enters training", async () => {
    const approved = await approvedStudy();
    expect(() => approveEligibility(approved, staff, at, { file, examDetails: "" })).toThrow(/รายละเอียดการสอบ/);
    const eligible = approveEligibility(approved, staff, at, { file, examDetails: "15 ม.ค. 2570" });
    expect(eligible.status).toBe("eligible");
    expect(workQueue([eligible])[0].task).toBe("selection");
    expect(recordSelection(eligible, "passed", staff, at).status).toBe("enrolled");
    const failed = recordSelection(eligible, "failed", staff, at);
    expect(() => recordSelection(failed, "passed", staff, at)).toThrow(/เหตุผล/);
    expect(recordSelection(failed, "passed", staff, at, "บันทึกผิดคน").status).toBe("enrolled");
  });

  it("entrance exam: the institution interview must be passed before the college exam", async () => {
    const application = complete(draft("entrance_exam", residency, { id: ORGANISATIONS.chula.id, name: ORGANISATIONS.chula.name }));
    const passed = admit(approveAllDocuments(await pay(submitApplication(application, templateForApplication(application), applicant, at))), staff, at);
    const before = { ...passed, institutionResult: undefined };
    expect(canActOn(vptCollege, before, "record_result")).toBe(false);
    expect(canActOn(vptCollege, before, "record_selection")).toBe(false);
    expect(canActOn(chulaAdmin, before, "record_selection")).toBe(true);
    expect(notificationFor(before, recordSelection(before, "passed", chulaAdmin, at))?.body).toContain("ผ่านการคัดเลือกของสถาบันฝึกอบรม");
    const failed = recordSelection(before, "failed", chulaAdmin, at);
    expect(canActOn(staff, failed, "revise_result")).toBe(false);
  });

  it("residency: 8 terms paid and certified, every yearly exam passed, 4 years completed", async () => {
    const application = complete(draft("entrance_exam", residency, { id: ORGANISATIONS.chula.id, name: ORGANISATIONS.chula.name }));
    const passed = recordResult(admit(approveAllDocuments(await pay(submitApplication(application, templateForApplication(application), applicant, at))), staff, at), "passed", vptCollege, at);
    let current: Application = await pay(enroll(passed, applicant, at), true);
    expect(current.status).toBe("enrolled");
    const years = { startDate: "2022-07-01", endDate: "2026-06-30", confirmed: true };
    const course = { title: "เภสัชบำบัด 1", type: "C" as const, grade: "S" };
    expect(() => submitTermReport(current, [{ ...course, grade: "G" }], chulaAdmin, at)).toThrow(/สัญลักษณ์/);
    expect(() => recordAssessment(current, "y1-written", "passed", chulaAdmin, at)).toThrow();
    expect(() => recordAssessment(current, "y3-written", "passed", vptCollege, at)).toThrow();

    for (let term = 1; term <= 8; term += 1) {
      expect(amountDue(current)).toBeUndefined();
      current = submitTermReport(submitTermReport(current, [course], chulaAdmin, at), [course], chulaAdmin, at);
      expect(current.termReports).toHaveLength(term);
      expect(workQueue([current])[0].task).toBe("certify_term");
      const certified = certifyTermReport(current, vptCollege, at);
      expect(notificationFor(current, certified)?.body).toContain(`ภาคที่ ${term}`);
      current = certified;
      if (term < 8) {
        expect(canActOn(chulaAdmin, current, "submit_term")).toBe(false); // ยังไม่ชำระภาคถัดไป
        expect(amountDue(current)).toMatchObject({ purpose: "tuition", amount: 30_000 });
        current = await pay(current);
        expect(current.status).toBe("enrolled");
      }
    }
    expect(amountDue(current)).toBeUndefined();
    expect(canActOn(chulaAdmin, current, "submit_term")).toBe(false);
    expect(() => submitCompletionReport(current, chulaAdmin, at, years)).toThrow(/ยังไม่ผ่าน/);
    for (const [id, owner] of [["y1-written", vptCollege], ["y1-oral", vptCollege], ["y3-written", vptCollege], ["y3-bedside", chulaAdmin], ["y4-proposal", chulaAdmin], ["y4-defense", chulaAdmin]] as const) {
      current = recordAssessment(recordAssessment(current, id, "failed", owner, at), id, "passed", owner, at);
    }
    expect(() => submitCompletionReport(current, chulaAdmin, at, { ...years, startDate: "2022-07-02" })).toThrow(/4 ปี/);
    expect(() => submitCompletionReport(current, chulaAdmin, at, { ...years, endDate: "2099-06-30" })).toThrow(/ยังไม่สิ้นสุด/);
    expect(() => submitCompletionReport(current, chulaAdmin, at, { ...years, startDate: "" })).toThrow(/วันเริ่ม/);
    expect(submitCompletionReport(current, chulaAdmin, at, years).completionReport).toMatchObject({ startDate: "2022-07-01", endDate: "2026-06-30" });
  });
});

describe("approval exam", () => {
  const offering = byId("approval:CIPT");
  const start = () => {
    const application = complete(draft("approval_exam", offering));
    return submitApplication(application, templateForApplication(application), applicant, at);
  };

  const announcement = { name: "ประกาศสภา.pdf", size: 100, type: "application/pdf", uploadedAt: at };
  const council = { decision: "approved" as const, meetingNo: "12/2569", announcementNo: "ภสภ 101/2569", announcementFile: announcement };

  it("turns each confirmed qualification into its own evidence document for review", () => {
    const submitted = start();
    const template = templateForApplication(submitted);
    const field = template.steps.flatMap((step) => step.fields).find((item) => item.type === "qualifications")!;
    const evidence = checkedEvidenceItems(field as Extract<typeof field, { type: "qualifications" }>, submitted.answers.qualifications);
    expect(evidence.length).toBeGreaterThan(0);
    expect(evidence.some(({ node }) => node.id.startsWith("general-"))).toBe(false);
    for (const { node } of evidence) expect(submitted.documents.some((document) => document.documentId === `qual:${node.id}` && document.required)).toBe(true);
    expect(submitted.documents.map((document) => document.documentId)).not.toContain("license");
  });

  it("CIPT college staff can approve eligibility for CIPT approval exams", async () => {
    const reviewing = await pay(start());
    expect(canActOn(ciptCollege, reviewing, "propose_president")).toBe(true);
    expect(canActOn(vptCollege, reviewing, "propose_president")).toBe(false);
  });

  it("pass → council approval (meeting no., announcement no., PDF) → ordinary-membership request", async () => {
    const eligible = admit(approveAllDocuments(await pay(start())), staff, at);
    const announced = recordResult(eligible, "passed", ciptCollege, at);
    expect(canActOn(staff, announced, "issue_approval")).toBe(false);
    const passed = proposeResult(announced, ciptCollege, at);
    expect(() => recordCouncilApproval(passed, { ...council, meetingNo: " " }, staff, at)).toThrow(/ประชุม/);
    expect(() => recordCouncilApproval(passed, { ...council, announcementFile: undefined }, staff, at)).toThrow(/ไฟล์ประกาศ/);
    expect(() => recordCouncilApproval(passed, { ...council, announcementFile: { ...announcement, name: "a.png", type: "image/png" } }, staff, at)).toThrow(/PDF/);
    const issued = recordCouncilApproval(passed, council, staff, at);
    expect(issued.status).toBe("approval_issued");
    expect(issued.examResult?.decision).toBe("passed");
    expect(issued.councilApproval).toMatchObject({ decision: "approved", meetingNo: "12/2569", announcementNo: "ภสภ 101/2569" });
    expect(issued.membershipUpgradeRequest?.status).toBe("awaiting_payment");
    expect(registryQueue([issued])).toEqual([expect.objectContaining({ target: "ordinary", status: "awaiting_payment" })]);
    expect(amountDue(issued)).toEqual({ purpose: "membership_upgrade", amount: 1500 });
    const extraordinary = registerExtraordinary(createMembershipRecord(applicant.userId), { paidAt: at, paymentReference: "EXT-1", actor: "system" });
    expect(() => approveMembershipRegistration(issued, extraordinary, "ordinary", staff, at)).toThrow(/ชำระค่าสมาชิกไม่ครบ/);
    const paid = await pay(issued);
    expect(paid.membershipUpgradeRequest?.status).toBe("paid");
    expect(registryQueue([paid])[0].status).toBe("ready");
    // TODO(business): ผู้ได้หนังสืออนุมัติที่ยังไม่เป็นวิสามัญ — model ปัจจุบันเลื่อนเป็นสามัญไม่ได้ เจ้าหน้าที่จะเห็นข้อความนี้
    expect(() => approveMembershipRegistration(paid, createMembershipRecord(applicant.userId), "ordinary", staff, at)).toThrow(/วิสามัญ/);
    const done = approveMembershipRegistration(paid, extraordinary, "ordinary", staff, at);
    expect(done.member.status).toBe("ordinary");
    expect(done.member.history.at(-1)).toMatchObject({ type: "upgraded_ordinary", from: "extraordinary", to: "ordinary", evidenceReference: "ภสภ 101/2569" });
    expect(done.application.membershipUpgradeRequest?.status).toBe("registered");
    expect(done.application.history.at(-1)?.note).toContain("สมาชิกวิสามัญ → สมาชิกสามัญ");
    expect(registryQueue([done.application])).toEqual([]);
  });

  it("council not approved closes the application and notifies the applicant", async () => {
    const passed = proposeResult(recordResult(admit(approveAllDocuments(await pay(start())), staff, at), "passed", staff, at), staff, at);
    const denied = recordCouncilApproval(passed, { ...council, decision: "not_approved" }, staff, at);
    expect(denied.status).toBe("approval_denied");
    expect(denied.membershipUpgradeRequest).toBeUndefined();
    expect(registryQueue([denied])).toEqual([]);
    const message = notificationFor(passed, denied);
    expect(message?.to).toBe(String(passed.answers.email));
    expect(message?.body).toContain("12/2569");
    expect(notificationFor(passed, passed)).toBeUndefined();
  });

  it("only royal staff record the council decision", async () => {
    const passed = proposeResult(recordResult(admit(approveAllDocuments(await pay(start())), staff, at), "passed", staff, at), staff, at);
    expect(canActOn({ ...chulaAdmin }, passed, "issue_approval")).toBe(false);
    expect(canActOn(ciptCollege, passed, "issue_approval")).toBe(false);
    expect(canActOn(staff, passed, "issue_approval")).toBe(true);
  });
});

describe("seats, fees and data layer", () => {
  it("counts active applications against the announced capacity only", () => {
    const base = draft("entrance_exam", byId("board:วภท."), { id: ORGANISATIONS.chula.id, name: "จุฬาฯ" });
    const active = { ...base, id: "A", status: "under_review" as const };
    const closed = { ...base, id: "B", status: "failed" as const };
    expect(seatsLeft(2, [active, closed], { offeringId: base.offeringId, institutionId: ORGANISATIONS.chula.id })).toBe(1);
    expect(seatsLeft(undefined, [active], { offeringId: base.offeringId })).toBeUndefined();
  });

  it("uses a labelled demo fee when the program has no announced rate, and the set rate when it has one", async () => {
    const pgx = complete(draft("entrance_exam", byId("board:CPPM"), { id: ORGANISATIONS.ramathibodi.id, name: "รามาธิบดี" }));
    const submitted = submitApplication(pgx, templateForApplication(pgx), applicant, at);
    expect(amountDue(submitted)).toEqual({ purpose: "application_fee", amount: 1_000, demo: true });
    expect((await pay(submitted)).status).toBe("under_review");
    expect(amountDue(setFee(submitted, "application", 1_500, staff, at))).toEqual({ purpose: "application_fee", amount: 1_500 });
    const creditBankDraft = { ...draft("study", programOfferings.find((item) => item.creditBankEligible && item.type === "short_course")!), subject: { id: "s", code: "CPAT201", titleTh: "x", credits: 18 } };
    expect(demoFee(creditBankDraft, "application")).toBe(18_000);
  });

  it("stores applications and membership through the repository interface", async () => {
    const memory = new Map<string, string>();
    const store: KeyValueStore = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => { memory.set(key, value); } };
    const repository = new LocalApplicationRepository(store);
    const application = draft("study", programOfferings.find((item) => item.type === "short_course")!);
    await repository.save(application);
    expect((await repository.get(application.id))?.status).toBe("draft");
    memory.set("pcor_applications_v1", "not json");
    expect(await repository.list()).toEqual([]);
    const membership = new LocalMembershipRepository(store);
    expect((await membership.get("member-1")).status).toBe("none");
  });

  it("mock payment adapter never charges a zero amount", async () => {
    expect((await adapter.charge({ reference: "R", amount: 0, description: "x", method: "promptpay" })).status).toBe("failed");
    expect((await adapter.charge({ reference: "R", amount: 100, description: "x", method: "credit_card", simulateDecline: true })).status).toBe("failed");
    expect((await adapter.charge({ reference: "R", amount: 100, description: "x", method: "credit_card" })).status).toBe("paid");
  });
});
