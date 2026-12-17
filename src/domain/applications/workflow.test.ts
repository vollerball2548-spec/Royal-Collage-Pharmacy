import { describe, expect, it } from "vitest";

import { LocalApplicationRepository, LocalMembershipRepository, type KeyValueStore } from "@/data/applications/repository";
import { MockPaymentAdapter } from "@/data/payments/adapter";
import type { FormAnswers } from "@/domain/forms/schema";
import { programOfferings, type ProgramOffering } from "@/roles/shared/features/admissions/program-offerings";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { ORGANISATION_LIST, ORGANISATIONS } from "@/roles/shared/features/roles/access-model";
import { createMembershipRecord, registerExtraordinary } from "@/roles/shared/features/membership/model";
import { DEFAULT_ROLE_ASSIGNMENTS, type RoleAssignment } from "@/roles/shared/features/roles/role-assignment";
import { checkedEvidenceItems } from "@/domain/forms/evaluate";
import { createDraftApplication, templateForApplication } from "./catalog";
import { creditRecordsFor, earnedCredits } from "./credit-records";
import { notificationFor, registryQueue } from "./follow-up";
import { workQueue } from "./work-queue";
import { demoFee } from "./demo-fees";
import type { Application, ApplicationActor, ApplicationKind } from "./model";
import {
  amountDue,
  applicationFeeVerified,
  approveEligibility,
  approveForPublication,
  applicationCollegeOrganisationId,
  approveMembershipRegistration,
  certifyCompletion,
  certifyTermReport,
  endorseCompletionReport,
  forwardCompletionReport,
  proposeCompletionReport,
  proposeResult,
  recordSelection,
  returnCompletionReport,
  submitCompletionReport,
  availableActions,
  canActOn,
  enroll,
  forwardToPresident,
  publishEligibility,
  recordCouncilApproval,
  recordPayment,
  recordAssessment,
  recordResult,
  reject,
  returnToStaff,
  requestRevision,
  resubmit,
  reviseResult,
  reviewDocument,
  saveDraft,
  seatsLeft,
  setFee,
  submitApplication,
  submitTermReport,
  verifyPayment,
} from "./workflow";

const at = "2026-11-25T03:00:00.000Z";
const applicant: ApplicationActor = { userId: "member-1", userName: "ภก.สมชาย ใจดี", role: "student", organisationId: ORGANISATIONS.siriraj.id };
const staff: ApplicationActor = { userId: "staff-001", userName: "เจ้าหน้าที่", role: "royal_college_staff", organisationId: ORGANISATIONS.royalCollege.id };
const chulaAdmin: ApplicationActor = { userId: "inst-chula", userName: "แอดมินจุฬาฯ", role: "institution_admin", organisationId: ORGANISATIONS.chula.id };
const sirirajAdmin: ApplicationActor = { userId: "inst-siriraj", userName: "แอดมินศิริราช", role: "institution_admin", organisationId: ORGANISATIONS.siriraj.id };
const vptCollege: ApplicationActor = { userId: "college-vpt", userName: "เจ้าหน้าที่วิทยาลัยเภสัชบำบัด", role: "institution_admin", organisationId: ORGANISATIONS.therapeuticCollege.id };
const ciptCollege: ApplicationActor = { userId: "college-cipt", userName: "เจ้าหน้าที่วิทยาลัยอุตสาหการ", role: "institution_admin", organisationId: ORGANISATIONS.industrialCollege.id };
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
  // ขั้นรับสมัครของระยะสั้นทดสอบแยกใน describe("study admission")
  if (paid.kind === "study" && paid.status === "under_review") return approveExam(paid, collegeStaffOf(paid), presidentOf(paid));
  return paid.status === "payment_review" ? verifyPayment(paid, staff, at) : paid;
}

/** เจ้าหน้าที่วิทยาลัยเจ้าของหลักสูตร */
function collegeStaffOf(application: Application): ApplicationActor {
  return { userId: "college-staff", userName: "เจ้าหน้าที่วิทยาลัย", role: "institution_admin", organisationId: applicationCollegeOrganisationId(application)! };
}

function approveAllDocuments(application: Application, reviewer: ApplicationActor = vptCollege) {
  return application.documents.reduce((current, document) => reviewDocument(current, document.documentId, "approved", reviewer, at), application);
}

const ciptPresidentTerm: RoleAssignment = {
  id: "term-cipt-test",
  userId: "president-cipt",
  userName: "ประธานวิทยาลัยอุตสาหการ",
  email: "president.cipt@rpc.ac.th",
  role: "president",
  organisationScope: ORGANISATIONS.industrialCollege,
  resourceScopes: ["signature:college"],
  collegeCode: ORGANISATIONS.industrialCollege.code,
  collegeName: ORGANISATIONS.industrialCollege.name,
  startsAt: "2026-01-01T00:00:00.000Z",
  endsAt: "2027-01-01T00:00:00.000Z",
  appointedBy: "test",
};
const vptPresidentTerm = DEFAULT_ROLE_ASSIGNMENTS.find((item) => item.id === "term-vpt-2569")!;
const vptPresident: ApplicationActor = {
  userId: vptPresidentTerm.userId,
  userName: vptPresidentTerm.userName,
  role: "president",
  organisationId: ORGANISATIONS.therapeuticCollege.id,
  presidentTerm: vptPresidentTerm,
};
const ciptPresident: ApplicationActor = {
  userId: ciptPresidentTerm.userId,
  userName: ciptPresidentTerm.userName,
  role: "president",
  organisationId: ORGANISATIONS.industrialCollege.id,
  presidentTerm: ciptPresidentTerm,
};

/** ประธานวิทยาลัยเจ้าของหลักสูตร (วาระทดสอบ) */
function presidentOf(application: Application): ApplicationActor {
  const college = ORGANISATION_LIST.find((organisation) => organisation.id === applicationCollegeOrganisationId(application))!;
  const term: RoleAssignment = { ...ciptPresidentTerm, id: `term-${college.id}`, userId: `president-${college.id}`, organisationScope: college, collegeCode: college.code!, collegeName: college.name };
  return { userId: term.userId, userName: term.userName, role: "president", organisationId: college.id, presidentTerm: term };
}

/** ใบสมัครสอบ: เจ้าหน้าที่ตรวจ → ประธานอนุมัติ → เจ้าหน้าที่ประกาศสิทธิ์สอบ */
function approveExam(
  application: Application,
  officer: ApplicationActor,
  president: ApplicationActor = vptPresident,
) {
  const verified = applicationFeeVerified(application) ? application : verifyPayment(application, officer, at);
  const forwarded = forwardToPresident(approveAllDocuments(verified, officer), officer, at);
  const approved = approveForPublication(forwarded, president, at);
  return publishEligibility(approved, officer, at);
}

describe("study admission (Flowchart วิทยาลัย ข้อ 1)", () => {
  const standard = programOfferings.find((item) => item.type === "short_course" && !item.creditBankEligible)!;
  const creditBank = programOfferings.find((item) => item.type === "short_course" && item.creditBankEligible)!;
  const rawPay = async (application: Application, hasActiveMembership = false) => {
    const due = amountDue(application)!;
    const reference = `${application.id}-${due.purpose}`;
    const result = await adapter.charge({ reference, amount: due.amount!, description: due.purpose, method: "promptpay" });
    return recordPayment(application, { ...result, reference, amount: due.amount! }, applicant, { hasActiveMembership });
  };

  it("college staff check payment and documents, the president approves, then staff record the approval", async () => {
    const submitted = submitApplication(complete(draft("study", standard)), templateForApplication(draft("study", standard)), applicant, at);
    const paid = await rawPay(submitted);
    expect(paid).toMatchObject({ status: "under_review", paymentReview: { next: "enrolled", paidAt: at } });
    expect(amountDue(paid)).toBeUndefined();
    expect(workQueue([paid])[0].task).toBe("review");
    const officer = collegeStaffOf(paid);
    // ราชวิทยาลัยไม่อยู่ในขั้นรับสมัคร
    for (const action of ["verify_payment", "review_document", "forward_to_president"] as const) expect(canActOn(staff, paid, action)).toBe(false);
    expect(() => forwardToPresident(approveAllDocuments(paid, officer), officer, at)).toThrow(/ยืนยันการชำระ/);

    const forwarded = forwardToPresident(approveAllDocuments(verifyPayment(paid, officer, at), officer), officer, at);
    expect(forwarded.status).toBe("awaiting_president");
    expect(workQueue([forwarded])[0].task).toBe("president");
    const president = presidentOf(forwarded);
    expect(canActOn(officer, forwarded, "approve_for_publication")).toBe(false);

    // มีข้อสอบถาม: ผู้สมัครแก้ แล้วเจ้าหน้าที่เสนอประธานอีกครั้ง
    const returned = returnToStaff(forwarded, president, at, "ขอสำเนาใบอนุญาตที่ชัดกว่านี้");
    expect(returned.status).toBe("needs_revision");
    const reuploaded = Object.fromEntries(Object.entries(returned.answers).map(([key, value]) => [key, value && typeof value === "object" && "uploadedAt" in value ? { ...value, uploadedAt: "2026-11-26T00:00:00.000Z" } : value])) as FormAnswers;
    const back = resubmit(returned, templateForApplication(returned), reuploaded, applicant, at, "แนบใหม่แล้ว");
    expect(back.status).toBe("under_review");
    const approved = approveForPublication(forwardToPresident(approveAllDocuments(back, officer), officer, at), president, at);
    expect(approved.status).toBe("president_approved");
    expect(workQueue([approved])[0].task).toBe("record_approval");

    const enrolled = publishEligibility(approved, officer, at);
    expect(enrolled.status).toBe("enrolled");
    expect(enrolled.paymentReview).toBeUndefined();

    const cb = submitApplication(complete(draft("study", creditBank)), templateForApplication(draft("study", creditBank)), applicant, at);
    const cbPaid = await rawPay(cb);
    expect(approveExam(cbPaid, collegeStaffOf(cbPaid), presidentOf(cbPaid)).status).toBe("membership_pending");
  });

  it("still lets royal staff verify a study application paid before the admission steps existed", () => {
    const legacy = { ...draft("study", standard), status: "payment_review" as const, paymentReview: { next: "enrolled" as const, paidAt: at } };
    expect(verifyPayment(legacy, staff, at).status).toBe("enrolled");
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
    const report = submitCompletionReport(enrolled, staff, at, { startDate: "2026-01-01", endDate: "2026-05-15", scores: { practice: 80, written: 70, practical: 70 } });
    const proposed = proposeCompletionReport(report, staff, at);
    expect(canActOn(staff, proposed, "endorse_report")).toBe(false); // ประธานวิทยาลัยเท่านั้น
    const returned = returnCompletionReport(proposed, presidentOf(proposed), at, "ขอแฟ้มปฏิบัติงานเพิ่ม");
    expect(returned.completionReport).toBeUndefined();
    expect(returned.history.at(-1)?.note).toContain("ร้อยละ 80");
    const endorsed = endorseCompletionReport(proposeCompletionReport(submitCompletionReport(returned, staff, at, { startDate: "2026-01-01", endDate: "2026-05-15", scores: { practice: 80, written: 70, practical: 70 } }), staff, at), presidentOf(proposed), at);
    expect(canActOn(staff, endorsed, "certify_completion")).toBe(false); // ต้องส่งต่อก่อน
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
    expect(approveExam(reviewing, vptCollege).status).toBe("eligible");
  });

  it("revision loop: staff flags a document, applicant re-uploads and resubmits", async () => {
    const reviewing = await pay(start());
    const flagged = reviewDocument(reviewing, "degree", "needs_revision", vptCollege, at, "สำเนาไม่ชัด");
    const revision = requestRevision(flagged, vptCollege, at, "แก้ไขสำเนาปริญญาบัตร");
    expect(revision.status).toBe("needs_revision");
    const template = templateForApplication(revision);
    expect(() => resubmit(revision, template, revision.answers, applicant, at)).toThrow(/แนบไฟล์ใหม่/);
    expect(() => resubmit(revision, template, { ...revision.answers, doc_degree: null }, applicant, at)).toThrow(/แนบไฟล์ใหม่/);
    const back = resubmit(revision, template, { ...revision.answers, doc_degree: { ...file, uploadedAt: "2026-11-26T00:00:00.000Z" } }, applicant, at);
    expect(back.status).toBe("under_review");
    expect(back.documents.find((document) => document.documentId === "degree")?.status).toBe("pending");
    expect(back.payments).toEqual(revision.payments);
    expect(back.history.at(-1)?.action).toBe("resubmit");
  });

  it("two-step approval: staff forward → president returns for revision → applicant resubmits → president approves", async () => {
    const reviewing = await pay(start());
    const verified = verifyPayment(reviewing, vptCollege, at);
    const forwarded = forwardToPresident(approveAllDocuments(verified), vptCollege, at);
    expect(forwarded.status).toBe("awaiting_president");
    expect(canActOn(vptCollege, forwarded, "approve_for_publication")).toBe(false);
    expect(canActOn(vptPresident, forwarded, "return_to_staff")).toBe(true);

    const revision = returnToStaff(forwarded, vptPresident, at, "ขอเอกสารยืนยันคุณสมบัติเพิ่มเติม");
    expect(revision.status).toBe("needs_revision");
    expect(revision.history.at(-1)).toMatchObject({ action: "return_to_staff", note: "ขอเอกสารยืนยันคุณสมบัติเพิ่มเติม" });

    const template = templateForApplication(revision);
    const resubmitted = resubmit(revision, template, {
      ...revision.answers,
      doc_degree: { ...file, uploadedAt: "2026-11-26T00:00:00.000Z" },
    }, applicant, at);
    expect(resubmitted.status).toBe("under_review");

    const approved = approveForPublication(
      forwardToPresident(approveAllDocuments(resubmitted), vptCollege, at),
      vptPresident,
      at,
    );
    expect(approved.status).toBe("president_approved");
    expect(publishEligibility(approved, vptCollege, at).status).toBe("eligible");
  });

  it("failed result closes the application and keeps the result in history", async () => {
    const eligible = recordSelection(approveExam(await pay(start()), vptCollege), "passed", chulaAdmin, at);
    const failed = recordResult(eligible, "failed", vptCollege, at, "คะแนนไม่ถึงเกณฑ์");
    expect(failed.status).toBe("failed");
    expect(failed.examResult?.decision).toBe("failed");
    expect(failed.history.at(-1)).toMatchObject({ action: "record_result", to: "failed" });
    expect(availableActions(applicant, failed)).toEqual([]);
  });

  it("pass → enroll → membership → enrolled; term fees are paid per term in course registration, not here", async () => {
    const passed = recordResult(recordSelection(approveExam(await pay(start()), vptCollege), "passed", chulaAdmin, at), "passed", vptCollege, at);
    const member = enroll(passed, applicant, at);
    expect(member.status).toBe("membership_pending");
    expect(amountDue(member)?.purpose).not.toBe("tuition");
    expect(enroll(passed, applicant, at, { hasActiveMembership: true }).status).toBe("enrolled");
    const feePaid = await pay(member);
    expect(approveMembershipRegistration(feePaid, createMembershipRecord(applicant.userId), "extraordinary", staff, at).application.status).toBe("enrolled");
  });

  it("college staff review for their own college; institution interviews first, then the college records the exam", async () => {
    const reviewing = await pay(start());
    expect(canActOn(vptCollege, reviewing, "review_document")).toBe(true);
    expect(canActOn(ciptCollege, reviewing, "review_document")).toBe(false);
    expect(canActOn(vptCollege, reviewing, "approve_eligibility")).toBe(false);
    expect(canActOn(vptCollege, reviewing, "forward_to_president")).toBe(true);
    const eligible = approveExam(reviewing, vptCollege);
    expect(eligible.status).toBe("eligible");
    // ยังไม่มีผลสัมภาษณ์ของสถาบัน
    expect(canActOn(staff, eligible, "record_result")).toBe(false);
    expect(canActOn(vptCollege, eligible, "record_selection")).toBe(true); // เจ้าหน้าที่วิทยาลัย/สถาบันบทบาทเดียว
    expect(canActOn(ciptCollege, eligible, "record_selection")).toBe(false);
    expect(canActOn(chulaAdmin, eligible, "record_selection")).toBe(true);
    const interviewed = recordSelection(eligible, "passed", chulaAdmin, at);
    expect(interviewed.status).toBe("eligible");
    expect(canActOn(chulaAdmin, interviewed, "record_result")).toBe(true); // สถาบันใต้วิทยาลัยเดียวกัน
    expect(canActOn(ciptCollege, interviewed, "record_result")).toBe(false);
    expect(() => recordResult(interviewed, "passed", ciptCollege, at)).toThrow(/สิทธิ์/);
    expect(canActOn(vptCollege, interviewed, "record_result")).toBe(true);
    expect(canActOn(staff, interviewed, "record_result")).toBe(false); // ประกาศผลสอบเป็นงานของวิทยาลัย (Flowchart ข้อ 2)
    const rejected = recordSelection(eligible, "failed", chulaAdmin, at);
    expect(rejected.status).toBe("failed");
    expect(canActOn(staff, rejected, "revise_result")).toBe(false);
    expect(() => recordSelection(rejected, "passed", chulaAdmin, at)).toThrow(/เหตุผล/);
    expect(canActOn(vptCollege, reviewing, "set_fee")).toBe(false);
  });

  it("revising a result needs a reason and keeps the earlier result", async () => {
    const eligible = recordSelection(approveExam(await pay(start()), vptCollege), "passed", chulaAdmin, at);
    const failed = recordResult(eligible, "failed", vptCollege, at, "คะแนน 60");
    expect(() => reviseResult(failed, "passed", vptCollege, at, " ")).toThrow(/เหตุผล/);
    expect(canActOn(ciptCollege, failed, "revise_result")).toBe(false);
    const revised = reviseResult(failed, "passed", vptCollege, at, "ตรวจคะแนนซ้ำ");
    expect(revised.status).toBe("passed");
    expect(revised.examResult?.revisions?.[0]).toMatchObject({ decision: "failed", note: "คะแนน 60", reason: "ตรวจคะแนนซ้ำ" });
    expect(revised.history.at(-1)).toMatchObject({ action: "revise_result", from: "failed", to: "passed" });
  });

  it("limits staff actions to the right people", async () => {
    const reviewing = await pay(start());
    expect(canActOn(chulaAdmin, reviewing, "review_document")).toBe(true);
    expect(canActOn(sirirajAdmin, reviewing, "review_document")).toBe(true); // สถาบันใต้วิทยาลัยเดียวกัน
    expect(canActOn(ciptCollege, reviewing, "review_document")).toBe(false);
    expect(canActOn({ ...applicant, userId: "someone-else" }, start(), "pay")).toBe(false);
    expect(canActOn(applicant, reviewing, "approve_eligibility")).toBe(false);
    expect(() => reject(reviewing, vptCollege, at, " ")).toThrow(/เหตุผล/);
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

  it("CIPT college staff forward applications and CIPT president approves them", async () => {
    const reviewing = await pay(start());
    expect(canActOn(ciptCollege, reviewing, "approve_eligibility")).toBe(false);
    expect(canActOn(ciptCollege, reviewing, "forward_to_president")).toBe(true);
    expect(canActOn(vptCollege, reviewing, "forward_to_president")).toBe(false);
    expect(approveExam(reviewing, ciptCollege, ciptPresident).status).toBe("eligible");
  });

  it("pass → council approval (meeting no., announcement no., PDF) → ordinary-membership request", async () => {
    const eligible = approveExam(await pay(start()), ciptCollege, ciptPresident);
    const unproposed = recordResult(eligible, "passed", ciptCollege, at);
    expect(canActOn(staff, unproposed, "issue_approval")).toBe(false);
    const passed = proposeResult(unproposed, ciptCollege, at);
    expect(canActOn(ciptCollege, passed, "propose_result")).toBe(false);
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
    const passed = proposeResult(recordResult(approveExam(await pay(start()), ciptCollege, ciptPresident), "passed", ciptCollege, at), ciptCollege, at);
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
    const passed = proposeResult(recordResult(approveExam(await pay(start()), ciptCollege, ciptPresident), "passed", ciptCollege, at), ciptCollege, at);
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

describe("selection by the institution and training until completion (Flowchart ข้อ 1.2, 2.1–2.5)", () => {
  const residency = byId("board:วภท.");
  const pay = async (application: Application, hasActiveMembership = false) => {
    const due = amountDue(application)!;
    const reference = `${application.id}-${due.purpose}-${application.payments.length}`;
    const result = await adapter.charge({ reference, amount: due.amount!, description: due.purpose, method: "promptpay" });
    return recordPayment(application, { ...result, reference, amount: due.amount! }, applicant, { hasActiveMembership });
  };
  const eligibleResidency = async () => {
    const application = complete(draft("entrance_exam", residency, { id: ORGANISATIONS.chula.id, name: ORGANISATIONS.chula.name }));
    return approveExam(await pay(submitApplication(application, templateForApplication(application), applicant, at)), vptCollege);
  };

  it("eligibility can be published with the exam announcement (PDF) and details", async () => {
    const application = complete(draft("entrance_exam", residency, { id: ORGANISATIONS.chula.id, name: ORGANISATIONS.chula.name }));
    const reviewing = await pay(submitApplication(application, templateForApplication(application), applicant, at));
    const approved = approveForPublication(forwardToPresident(approveAllDocuments(verifyPayment(reviewing, vptCollege, at), vptCollege), vptCollege, at), vptPresident, at);
    expect(() => publishEligibility(approved, vptCollege, at, { file, examDetails: " " })).toThrow(/รายละเอียดการสอบ/);
    expect(() => publishEligibility(approved, vptCollege, at, { examDetails: "15 ม.ค. 2570" })).toThrow(/PDF/);
    const eligible = publishEligibility(approved, vptCollege, at, { file, examDetails: "15 ม.ค. 2570" });
    expect(eligible.eligibilityAnnouncement).toMatchObject({ examDetails: "15 ม.ค. 2570" });
    expect(workQueue([eligible])[0].task).toBe("selection");
  });

  it("residency: 8 terms certified, every yearly exam passed, 4 years completed", async () => {
    const passed = recordResult(recordSelection(await eligibleResidency(), "passed", chulaAdmin, at), "passed", vptCollege, at);
    let current: Application = enroll(passed, applicant, at, { hasActiveMembership: true });
    expect(current.status).toBe("enrolled");
    const years = { startDate: "2022-07-01", endDate: "2026-06-30", confirmed: true };
    const course = { title: "เภสัชบำบัด 1", type: "C" as const, grade: "S" };
    expect(() => submitTermReport(current, [{ ...course, grade: "G" }], chulaAdmin, at)).toThrow(/สัญลักษณ์/);
    expect(() => recordAssessment(current, "y1-written", "passed", ciptCollege, at)).toThrow();
    expect(recordAssessment(current, "y1-written", "passed", chulaAdmin, at).assessments?.["y1-written"]?.decision).toBe("passed");
    expect(() => recordAssessment(current, "y3-written", "passed", vptCollege, at)).toThrow();

    for (let term = 1; term <= 8; term += 1) {
      expect(amountDue(current)).toBeUndefined();
      current = submitTermReport(submitTermReport(current, [course], chulaAdmin, at), [course], chulaAdmin, at);
      expect(current.termReports).toHaveLength(term);
      expect(workQueue([current])[0].task).toBe("certify_term");
      expect(canActOn(ciptCollege, current, "certify_term")).toBe(false);
      current = certifyTermReport(current, vptCollege, at);
      if (term < 8) expect(canActOn(chulaAdmin, current, "submit_term")).toBe(true);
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

  it("an approval-letter holder who is not extraordinary cannot pay the ordinary-membership fee yet", async () => {
    const issued = { ...(await eligibleResidency()), kind: "approval_exam" as const, status: "approval_issued" as const, membershipUpgradeRequest: { status: "awaiting_payment" as const, requestedAt: at } };
    const due = amountDue(issued)!;
    const result = await adapter.charge({ reference: "UP-1", amount: due.amount!, description: due.purpose, method: "promptpay" });
    expect(() => recordPayment(issued, { ...result, reference: "UP-1", amount: due.amount! }, applicant, { hasActiveMembership: true, isExtraordinary: false })).toThrow(/วิสามัญ/);
  });
});
