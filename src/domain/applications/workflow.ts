import {
  effectiveMembershipStatus,
  membershipPolicy,
  membershipStatusLabel,
  registerExtraordinary,
  renewExtraordinary,
  upgradeToOrdinary,
  type MembershipRecord,
} from "@/roles/shared/features/membership/model";
import { hasResourceScope, organisationContains, ORGANISATIONS, ORGANISATION_LIST } from "@/roles/shared/features/roles/access-model";
import { isRoleAssignmentActive } from "@/roles/shared/features/roles/role-assignment";
import { allFields, checkedEvidenceItems, isFileValue, isPdf, isRequired, isVisible, validateForm, visibleDocumentFields } from "@/domain/forms/evaluate";
import type { FileValue, FormAnswers, FormTemplate } from "@/domain/forms/schema";
import type {
  Application,
  ApplicationActor,
  ApplicationDocument,
  ApplicationKind,
  ApplicationStatus,
  AuditEntry,
  CompletionReport,
  CompletionScores,
  CouncilApproval,
  DocumentReviewStatus,
  PaymentPurpose,
  PaymentRecord,
  TermReport,
} from "./model";
import { closedStatuses, COMPLETION_SCORES, completionReportSummary } from "./model";
import type { PaymentResult } from "@/data/payments/adapter";
import { demoFee } from "./demo-fees";
import { COURSE_GRADES, minimumDuration, trainingPlanFor, type PlanExam } from "@/domain/training/plan";

/**
 * Workflow แยก 3 เส้นทาง
 * ทุกเส้นทางผ่านขั้นรับสมัครชุดเดียวกัน (Flowchart วิทยาลัย ข้อ 1):
 *   ชำระ → เจ้าหน้าที่สถาบัน/วิทยาลัยยืนยันค่าสมัครและตรวจเอกสาร (↔ แก้ไข) → ส่งประธานวิทยาลัย
 *   (↔ มีข้อสอบถาม ผู้สมัครแก้แล้วเสนอใหม่) → ประธานอนุมัติผู้สมัคร → เจ้าหน้าที่บันทึกผลอนุมัติและแจ้งผู้สมัคร
 * - study:          ขั้นรับสมัคร → (Credit Bank: รอขึ้นทะเบียนวิสามัญ) → ฝึกอบรม → สำเร็จ
 * - entrance_exam:  ร่าง → รอชำระค่าสมัคร → เจ้าหน้าที่วิทยาลัยตรวจ → ประธานวิทยาลัยพิจารณา
 *                   → เจ้าหน้าที่วิทยาลัยประกาศสิทธิ์สอบและบันทึกผล
 *                   → ผ่าน: ลงทะเบียน + ชำระค่าเรียน → วิสามัญ → ลงทะเบียนเรียน
 * - approval_exam:  ตรวจและอนุมัติสิทธิ์สอบเช่นเดียวกับ entrance_exam
 *                   → ผ่าน: วิทยาลัยเสนอผลต่อที่ประชุมราชวิทยาลัย → สภาฯ พิจารณา (เลขที่ประชุม/ประกาศ) → อนุมัติ: คำขอเลื่อนเป็นสมาชิกสามัญ
 * - entrance_exam หลังประกาศสิทธิ์สอบ: สัมภาษณ์/คัดเลือกกับสถาบัน → สอบกับวิทยาลัย (Flowchart วิทยาลัย)
 * - ระหว่างฝึกอบรม (หลักสูตรที่มีแผนการฝึก): สถาบันส่งผลรายภาค → วิทยาลัยรับรอง · สอบประเมินรายชั้นปี
 * - รายงานผล: สถาบันส่ง → เจ้าหน้าที่วิทยาลัยเสนอประธาน → ประธานรับรอง (หรือส่งกลับ) → เจ้าหน้าที่วิทยาลัยส่งราชวิทยาลัย
 *             → ราชวิทยาลัยบันทึกมติที่ประชุมและประกาศรับรอง
 */
// TODO(business): flow ใหม่ให้ชำระค่าสมัครก่อนเจ้าหน้าที่ตรวจ — หากตรวจแล้วไม่ผ่านจะคืนเงินหรือไม่ ยังไม่มีระเบียบ

export type ApplicantAction = "save_draft" | "submit" | "pay" | "resubmit" | "enroll" | "cancel";
export type StaffAction = "set_fee" | "review_document" | "request_revision" | "approve_eligibility" | "reject" | "record_result" | "revise_result" | "issue_approval" | "approve_registration" | "verify_payment" | "submit_report" | "endorse_report" | "certify_completion" | "forward_to_president" | "publish_eligibility" | "record_selection" | "propose_result" | "submit_term" | "certify_term" | "record_assessment" | "propose_report" | "forward_report";
export type PresidentAction = "return_to_staff" | "approve_for_publication" | "return_report";
export type ApplicationAction = ApplicantAction | StaffAction | PresidentAction;

export const actionLabel: Readonly<Record<ApplicationAction, string>> = {
  save_draft: "บันทึกร่าง",
  submit: "ส่งใบสมัคร",
  pay: "ชำระเงิน",
  resubmit: "ส่งเอกสารแก้ไข",
  enroll: "ลงทะเบียนเข้ารับการฝึกอบรม",
  cancel: "ยกเลิกใบสมัคร",
  set_fee: "กำหนดค่าธรรมเนียม",
  verify_payment: "ยืนยันการชำระเงิน",
  review_document: "ตรวจเอกสาร",
  request_revision: "ขอให้แก้ไขเอกสาร",
  approve_eligibility: "อนุมัติสิทธิ์สอบ / ประกาศรายชื่อ",
  forward_to_president: "ส่งให้ประธานวิทยาลัยพิจารณา",
  return_to_staff: "มีข้อสอบถาม / ส่งกลับให้ผู้สมัครแก้ไข",
  approve_for_publication: "ประธานวิทยาลัยอนุมัติผู้สมัคร",
  publish_eligibility: "บันทึกผลอนุมัติและแจ้งผู้สมัคร",
  reject: "ไม่อนุมัติ",
  record_result: "บันทึกผลสอบ",
  revise_result: "แก้ไขผลสอบ",
  record_selection: "บันทึกผลคัดเลือกของสถาบัน",
  propose_result: "เสนอผลสอบต่อที่ประชุมราชวิทยาลัย",
  submit_term: "ส่งผลการฝึกอบรมประจำภาค",
  certify_term: "รับรองผลการฝึกอบรมประจำภาค",
  record_assessment: "บันทึกผลสอบประเมินรายชั้นปี",
  issue_approval: "บันทึกผลอนุมัติหนังสืออนุมัติ (สภาฯ)",
  approve_registration: "อนุมัติขึ้นทะเบียนสมาชิก",
  submit_report: "ส่งรายงานผลการฝึกอบรมไปยังวิทยาลัย",
  propose_report: "เสนอรายงานผลต่อประธานวิทยาลัย",
  endorse_report: "ประธานรับรองรายงานผล",
  return_report: "ส่งรายงานผลกลับให้สถาบันแก้ไข",
  forward_report: "ส่งรายงานผลที่รับรองแล้วให้ราชวิทยาลัย",
  certify_completion: "ออกประกาศรับรองรายชื่อ",
};

const APPLICANT_ACTIONS: readonly ApplicationAction[] = ["save_draft", "submit", "pay", "resubmit", "enroll", "cancel"];

const examReviewSteps = {
  review_document: ["under_review", "needs_revision"],
  request_revision: ["under_review"],
  approve_eligibility: ["under_review"],
  reject: ["under_review", "needs_revision"],
  verify_payment: ["under_review"],
  forward_to_president: ["under_review"],
  return_to_staff: ["awaiting_president"],
  approve_for_publication: ["awaiting_president"],
  publish_eligibility: ["president_approved"],
  record_result: ["eligible"],
  revise_result: ["passed", "failed"],
} as const;

/** ขั้นรายงานผล ใช้ร่วมกันทุกหลักสูตรที่มีการฝึกอบรม */
/** ขั้นรับสมัครของหลักสูตรระยะสั้น — ไม่มีสอบ ประธานอนุมัติแล้วเข้าฝึกอบรมเลย */
const studyAdmissionSteps = {
  review_document: examReviewSteps.review_document, request_revision: examReviewSteps.request_revision, reject: examReviewSteps.reject,
  forward_to_president: examReviewSteps.forward_to_president, return_to_staff: examReviewSteps.return_to_staff,
  approve_for_publication: examReviewSteps.approve_for_publication, publish_eligibility: examReviewSteps.publish_eligibility,
} as const;

const reportSteps = {
  submit_report: ["enrolled"], propose_report: ["enrolled"], endorse_report: ["enrolled"], return_report: ["enrolled"],
  forward_report: ["enrolled"], certify_completion: ["enrolled"],
} as const;

const allowedFrom: Readonly<Record<ApplicationKind, Partial<Record<ApplicationAction, readonly ApplicationStatus[]>>>> = {
  study: {
    save_draft: ["draft"], submit: ["draft"], pay: ["awaiting_payment", "membership_pending"], cancel: ["draft", "awaiting_payment"],
    resubmit: ["needs_revision"],
    ...studyAdmissionSteps, ...reportSteps,
    // payment_review: ใบสมัครที่ชำระก่อนเปลี่ยนเป็นขั้นรับสมัครชุดเดียวกัน
    set_fee: ["awaiting_payment"], approve_registration: ["membership_pending"], verify_payment: ["under_review", "payment_review"],
  },
  entrance_exam: {
    save_draft: ["draft"], submit: ["draft"], pay: ["awaiting_payment", "awaiting_tuition", "membership_pending"], cancel: ["draft", "awaiting_payment"],
    resubmit: ["needs_revision"], enroll: ["passed"],
    ...examReviewSteps, ...reportSteps,
    record_selection: ["eligible", "failed"], submit_term: ["enrolled"], certify_term: ["enrolled"], record_assessment: ["enrolled"],
    set_fee: ["awaiting_payment", "passed"], approve_registration: ["membership_pending"], verify_payment: ["under_review", "payment_review"],
  },
  approval_exam: {
    save_draft: ["draft"], submit: ["draft"], pay: ["awaiting_payment", "approval_issued"], cancel: ["draft", "awaiting_payment"],
    resubmit: ["needs_revision"],
    ...examReviewSteps,
    set_fee: ["awaiting_payment"], propose_result: ["passed"], issue_approval: ["passed"], approve_registration: ["approval_issued"],
  },
};

const collegeStaffExamActions: readonly ApplicationAction[] = [
  "review_document", "request_revision", "verify_payment", "forward_to_president",
  "publish_eligibility", "reject",
];
const legacyExamActions: readonly ApplicationAction[] = [
  "review_document", "request_revision", "approve_eligibility", "reject", "record_result", "revise_result",
];

/** งานฝั่งวิทยาลัย และงานฝั่งสถาบัน — ทำโดยเจ้าหน้าที่วิทยาลัย/สถาบันบทบาทเดียวกัน */
const collegeOnlyActions: readonly ApplicationAction[] = ["record_result", "revise_result", "propose_result", "certify_term", "propose_report", "forward_report"];
const institutionOnlyActions: readonly ApplicationAction[] = ["record_selection", "submit_term", "submit_report"];

/** ขั้นที่อยู่ในสถานะเดียวกันต้องทำตามลำดับ — ใบสมัครยังเป็น enrolled จนกว่าจะประกาศรับรอง */
function stepReady(application: Application, action: ApplicationAction) {
  const report = application.completionReport;
  const lastTerm = application.termReports?.at(-1);
  switch (action) {
    case "record_selection": return application.status === "failed" ? application.institutionResult?.decision === "failed" : application.institutionResult?.decision !== "passed";
    case "record_result": return application.kind !== "entrance_exam" || application.institutionResult?.decision === "passed";
    case "revise_result": return application.institutionResult?.decision !== "failed";
    // ส่งซ้ำเพื่อแก้ไขได้จนกว่าวิทยาลัยจะรับรอง · ภาคถัดไปส่งได้เมื่อภาคก่อนรับรองแล้ว (ค่าลงทะเบียนรายภาคเก็บที่เมนูลงทะเบียนเรียน)
    case "submit_term": {
      const plan = trainingPlanFor(application);
      return Boolean(plan && !report && ((lastTerm && !lastTerm.certifiedAt) || (application.termReports?.length ?? 0) < plan.terms));
    }
    case "certify_term": return Boolean(lastTerm && !lastTerm.certifiedAt);
    case "record_assessment": return Boolean(trainingPlanFor(application) && !report);
    case "submit_report": return !report;
    case "propose_report": return Boolean(report && !report.proposedAt && !report.endorsedAt);
    case "endorse_report":
    case "return_report": return Boolean(report?.proposedAt && !report.endorsedAt);
    case "forward_report": return Boolean(report?.endorsedAt && !report.forwardedAt);
    case "certify_completion": return Boolean(report?.forwardedAt);
    case "propose_result": return !application.resultProposal;
    case "issue_approval": return Boolean(application.resultProposal);
    default: return true;
  }
}

/** วิทยาลัยเจ้าของใบสมัคร (องค์กรประเภท college ที่ code ตรงกับ collegeCode) */
export function applicationCollegeOrganisationId(application: Pick<Application, "collegeCode">) {
  return ORGANISATION_LIST.find((organisation) => organisation.kind === "college" && organisation.code === application.collegeCode)?.id;
}

/** ประธานวิทยาลัยเจ้าของหลักสูตรที่ยังอยู่ในวาระและมีสิทธิ์ลงนามของวิทยาลัย */
function isCollegePresidentOf(actor: ApplicationActor, application: Application, now: Date) {
  const term = actor.presidentTerm;
  return actor.role === "president" && term?.role === "president" &&
    term.userId === actor.userId && term.organisationScope.kind === "college" &&
    term.organisationScope.id === actor.organisationId && term.collegeCode === application.collegeCode &&
    applicationCollegeOrganisationId(application) === actor.organisationId &&
    hasResourceScope(term.resourceScopes, "signature:college") &&
    isRoleAssignmentActive(term, now);
}

export function canReviewAsCollegePresident(actor: ApplicationActor, application: Application, now = new Date()) {
  return isCollegePresidentOf(actor, application, now) &&
    application.status === "awaiting_president";
}

/**
 * เจ้าหน้าที่วิทยาลัย/สถาบันเป็นบทบาทเดียว (institution_admin): ดูแลใบสมัครของวิทยาลัยที่ตนสังกัด
 * (สังกัดสถาบัน = วิทยาลัยแม่ของสถาบัน) และใบสมัครที่เลือกสถาบันในขอบเขตตน
 */
export function staffCoversApplication(organisationId: string, application: Pick<Application, "collegeCode" | "institutionId">) {
  const scope = ORGANISATION_LIST.find((organisation) => organisation.id === organisationId);
  if (!scope) return false;
  const owner = applicationCollegeOrganisationId(application);
  const staffCollege = scope.kind === "institution" ? ORGANISATION_LIST.find((organisation) => organisation.id === scope.parentId) : scope;
  return Boolean((owner && staffCollege && organisationContains(staffCollege, owner)) ||
    (application.institutionId && organisationContains(scope, application.institutionId)));
}

export function canActOn(actor: ApplicationActor, application: Application, action: ApplicationAction, now = new Date()) {
  const from = allowedFrom[application.kind][action];
  if (!from || !from.includes(application.status) || !stepReady(application, action)) return false;
  // ใบสมัครสอบใช้การอนุมัติสองชั้น: เจ้าหน้าที่ส่งต่อ แล้วประธานอนุมัติ จากนั้นจึงประกาศสิทธิ์สอบ
  if (application.kind !== "study" && action === "approve_eligibility") return false;
  if (APPLICANT_ACTIONS.includes(action)) {
    return actor.role === "student" && actor.userId === application.applicantId;
  }
  if (action === "return_to_staff" || action === "approve_for_publication") {
    return canReviewAsCollegePresident(actor, application, now);
  }
  // รับรองรายงานผลเป็นงานของประธานวิทยาลัย — เจ้าหน้าที่ทำแทนไม่ได้
  if (action === "endorse_report" || action === "return_report") {
    return isCollegePresidentOf(actor, application, now);
  }
  const royalStaff = actor.role === "royal_college_staff" && actor.organisationId === ORGANISATIONS.royalCollege.id;
  const staff = actor.role === "institution_admin" && staffCoversApplication(actor.organisationId, application);
  // ผลสอบ: เจ้าหน้าที่วิทยาลัย/สถาบันเท่านั้น (Flowchart วิทยาลัย ข้อ 2)
  if (action === "record_result" || action === "revise_result") return staff;
  // การยืนยันค่าสมัครสอบอยู่ในขั้นตรวจของวิทยาลัย ส่วนค่าลงทะเบียนยังใช้ขั้นเดิมของราชวิทยาลัย
  const examPayment = action === "verify_payment" && application.status === "under_review";
  const examAction = examPayment || (action !== "verify_payment" && collegeStaffExamActions.includes(action)) ||
    legacyExamActions.includes(action);
  if (examAction) {
    if (!staff || !collegeStaffExamActions.includes(action)) return false;
    return !examPayment || Boolean(paidPayment(application, "application_fee") && !applicationFeeVerified(application));
  }
  if (royalStaff) return true;
  return staff && (collegeOnlyActions.includes(action) || institutionOnlyActions.includes(action) || action === "record_assessment");
}

export function availableActions(actor: ApplicationActor, application: Application): ApplicationAction[] {
  return (Object.keys(actionLabel) as ApplicationAction[]).filter((action) => canActOn(actor, application, action));
}

function audit(actor: ApplicationActor, at: string, action: string, extra: Partial<AuditEntry> = {}): AuditEntry {
  return { at, actorId: actor.userId, actorName: actor.userName, actorRole: actor.role, action, ...extra };
}

function move(application: Application, to: ApplicationStatus, actor: ApplicationActor, at: string, action: string, note?: string, patch: Partial<Application> = {}): Application {
  return {
    ...application,
    ...patch,
    status: to,
    updatedAt: at,
    history: [...application.history, audit(actor, at, action, { from: application.status, to, ...(note ? { note } : {}) })],
  };
}

function assertCan(actor: ApplicationActor, application: Application, action: ApplicationAction, at?: string) {
  if (!canActOn(actor, application, action, at ? new Date(at) : undefined)) {
    throw new Error(`ไม่สามารถ "${actionLabel[action]}" ได้ในสถานะปัจจุบัน หรือไม่มีสิทธิ์`);
  }
}

// ─── เอกสาร ────────────────────────────────────────────────────────────────────

function sameAttachment(before?: FileValue, after?: FileValue) {
  if (before?.ref || after?.ref) return Boolean(before?.ref && before.ref === after?.ref);
  return before?.name === after?.name && before?.uploadedAt === after?.uploadedAt;
}

/** สร้าง/ปรับ checklist ตามฟิลด์แนบไฟล์ที่มองเห็นได้ในฟอร์ม โดยคงผลตรวจเดิมของเอกสารที่ไม่เปลี่ยนไฟล์ */
export function syncDocuments(template: FormTemplate, answers: FormAnswers, context: Application["context"], previous: readonly ApplicationDocument[] = []): ApplicationDocument[] {
  const entries: { documentId: string; label: string; required: boolean; file?: FileValue }[] = [
    ...visibleDocumentFields(template, answers, context).map((field) => ({
      documentId: field.documentId, label: field.label, required: isRequired(field, answers, context), file: answers[field.id] as FileValue | undefined,
    })),
    // หลักฐานรายข้อคุณสมบัติ: 1 PDF ต่อข้อที่ผู้สมัครยืนยัน → เจ้าหน้าที่ตรวจทีละข้อ
    ...allFields(template)
      .filter((field): field is Extract<typeof field, { type: "qualifications" }> => field.type === "qualifications" && isVisible(field, answers, context))
      .flatMap((field) => checkedEvidenceItems(field, answers[field.id]).map(({ node, file }) => ({ documentId: `qual:${node.id}`, label: `หลักฐานคุณสมบัติ: ${node.label}`, required: true, file }))),
  ];
  return entries.map(({ documentId, label, required, file }) => {
    const before = previous.find((document) => document.documentId === documentId);
    const sameFile = sameAttachment(before?.file, file);
    return sameFile && before
      ? { ...before, label, required }
      : { documentId, label, required, ...(file ? { file } : {}), status: "pending" as const };
  });
}

export function requiredDocumentsApproved(application: Application) {
  return application.documents.every((document) => !document.required || (document.file && document.status === "approved"));
}

export function applicationFeeVerified(application: Application) {
  const paid = paidPayment(application, "application_fee");
  return paid !== undefined && application.applicationFeeVerification?.reference === paid.reference;
}

// ─── การกระทำของผู้สมัคร ─────────────────────────────────────────────────────────

export function saveDraft(application: Application, template: FormTemplate, answers: FormAnswers, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "save_draft");
  const changed = Object.keys(answers).filter((key) => JSON.stringify(answers[key]) !== JSON.stringify(application.answers[key]));
  return {
    ...application,
    answers,
    documents: syncDocuments(template, answers, application.context, application.documents),
    updatedAt: at,
    history: changed.length > 0 ? [...application.history, audit(actor, at, "save_draft", { changedFields: changed })] : application.history,
  };
}

export function submitApplication(application: Application, template: FormTemplate, actor: ApplicationActor, at: string, seatsLeft?: number): Application {
  assertCan(actor, application, "submit");
  const errors = validateForm(template, application.answers, application.context);
  if (errors.length > 0) throw new Error(`ข้อมูลยังไม่ครบ: ${errors[0].message}`);
  if (seatsLeft !== undefined && seatsLeft <= 0) throw new Error("ที่นั่งของสถาบัน/รอบนี้เต็มแล้ว");
  return move(application, "awaiting_payment", actor, at, "submit", undefined, {
    submittedAt: at,
    documents: syncDocuments(template, application.answers, application.context, application.documents),
  });
}

/** ยอดที่ต้องชำระในสถานะปัจจุบัน — amount undefined เมื่อยังไม่มีอัตรา · demo = ใช้อัตราตัวอย่างของระบบเดโม่ */
export function amountDue(application: Application): { purpose: PaymentPurpose; amount?: number; demo?: true } | undefined {
  const fee = (purpose: "application" | "tuition", paymentPurpose: PaymentPurpose) => {
    const set = application.fees[purpose];
    if (set !== undefined) return { purpose: paymentPurpose, amount: set };
    const demo = demoFee(application, purpose);
    return demo === undefined ? { purpose: paymentPurpose, amount: undefined } : { purpose: paymentPurpose, amount: demo, demo: true as const };
  };
  switch (application.status) {
    case "awaiting_payment":
      return fee("application", "application_fee");
    case "awaiting_tuition":
      return fee("tuition", "tuition");
    case "membership_pending":
      return membershipFeePaid(application) ? undefined : { purpose: "membership", amount: membershipPolicy.extraordinaryFee };
    case "approval_issued":
      return application.membershipUpgradeRequest?.status === "awaiting_payment"
        ? { purpose: "membership_upgrade", amount: membershipPolicy.ordinaryFee }
        : undefined;
    default:
      return undefined;
  }
}

/** บันทึกผลชำระจาก Payment Adapter แล้วเลื่อนสถานะ */
export function recordPayment(
  application: Application,
  result: PaymentResult & { reference: string; amount: number },
  actor: ApplicationActor,
  context: { hasActiveMembership: boolean; isExtraordinary?: boolean },
): Application {
  assertCan(actor, application, "pay");
  const due = amountDue(application);
  // TODO(business): ผู้ได้หนังสืออนุมัติที่ไม่ได้เป็นวิสามัญ รอมติราชวิทยาลัย — ไม่รับเงินที่ขึ้นทะเบียนให้ไม่ได้
  if (due?.purpose === "membership_upgrade" && context.isExtraordinary === false) throw new Error("เลื่อนเป็นสมาชิกสามัญได้เฉพาะสมาชิกวิสามัญที่ยังมีผล");
  if (!due || due.amount === undefined) throw new Error("ยังไม่มีอัตราค่าธรรมเนียมสำหรับรายการนี้");
  if (result.amount !== due.amount) throw new Error("ยอดชำระไม่ตรงกับยอดที่ต้องชำระ");
  const payment: PaymentRecord = {
    purpose: due.purpose, amount: result.amount, reference: result.reference, chargeId: result.chargeId,
    adapter: result.adapter, status: result.status, processedAt: result.processedAt,
  };
  const withPayment = { ...application, payments: [...application.payments, payment] };
  if (result.status !== "paid") {
    return { ...withPayment, updatedAt: result.processedAt, history: [...application.history, audit(actor, result.processedAt, `payment_${result.status}`, { note: payment.reference })] };
  }
  const at = result.processedAt;
  const creditBank = application.context.creditBank === true;
  // ชำระค่าลงทะเบียนแล้วรอระบบตรวจสอบ (ไม่เกิน 7 วัน) — เจ้าหน้าที่ราชวิทยาลัยยืนยันแล้วจึงไปขั้นถัดไป
  const review = (next: "enrolled" | "membership_pending") =>
    move(withPayment, "payment_review", actor, at, "pay", payment.reference, { paymentReview: { next, paidAt: at } });
  switch (due.purpose) {
    case "application_fee":
      // ระยะสั้น: เข้าขั้นรับสมัคร — จำไว้ว่าอนุมัติแล้วไปขั้นไหน (Credit Bank ที่ยังไม่เป็นสมาชิก ต้องขึ้นทะเบียนวิสามัญก่อน)
      if (application.kind === "study") {
        return move(withPayment, "under_review", actor, at, "pay", payment.reference, {
          paymentReview: { next: creditBank && !context.hasActiveMembership ? "membership_pending" : "enrolled", paidAt: at },
        });
      }
      // สอบคัดเลือก / สอบหนังสืออนุมัติ: เข้าสู่การตรวจเอกสารและคุณสมบัติ (สถานะ "รอตรวจสอบ ไม่เกิน 7 วัน")
      return move(withPayment, "under_review", actor, at, "pay", payment.reference);
    case "tuition":
      return review(context.hasActiveMembership ? "enrolled" : "membership_pending");
    case "membership":
      // ชำระแล้วรอเจ้าหน้าที่ราชวิทยาลัยอนุมัติขึ้นทะเบียน (approveMembershipRegistration) จึงจะลงทะเบียนเรียน
      return { ...withPayment, updatedAt: at, history: [...application.history, audit(actor, at, "pay_membership", { note: payment.reference })] };
    case "membership_upgrade":
      return {
        ...withPayment,
        membershipUpgradeRequest: { status: "paid", requestedAt: application.membershipUpgradeRequest?.requestedAt ?? at },
        updatedAt: at,
        history: [...application.history, audit(actor, at, "pay_membership_upgrade", { note: payment.reference })],
      };
  }
}

/** reply = คำชี้แจงของผู้สมัครต่อข้อสอบถาม เก็บในประวัติ */
export function resubmit(application: Application, template: FormTemplate, answers: FormAnswers, actor: ApplicationActor, at: string, reply?: string): Application {
  assertCan(actor, application, "resubmit");
  const documents = syncDocuments(template, answers, application.context, application.documents);
  const flagged = application.documents.filter((document) => document.status === "needs_revision" || document.status === "rejected");
  const replaced = (documentId: string, previous?: FileValue) => {
    const file = documents.find((document) => document.documentId === documentId)?.file;
    return isFileValue(file) && !sameAttachment(previous, file);
  };
  if (flagged.some((document) => !replaced(document.documentId, document.file)) ||
      documents.some((document) => document.status === "needs_revision" || document.status === "rejected")) {
    throw new Error("กรุณาแนบไฟล์ใหม่แทนเอกสารที่ขอให้แก้ไขก่อนส่ง");
  }
  if (!flagged.length && !documents.some((document) => replaced(document.documentId, application.documents.find((item) => item.documentId === document.documentId)?.file))) {
    throw new Error("กรุณาอัปโหลดเอกสารแก้ไขอย่างน้อยหนึ่งรายการก่อนส่ง");
  }
  return move({ ...application, answers, documents }, "under_review", actor, at, "resubmit", reply?.trim() || undefined);
}

/**
 * ยืนยันเข้ารับการฝึกอบรมหลังสอบผ่าน
 * - หลักสูตรที่มีแผนรายภาค (ป.ชั้นสูง 1 ปี / วุฒิบัตร 4 ปี): ไม่เก็บค่าลงทะเบียนที่ใบสมัคร — ชำระรายภาคที่เมนู "ลงทะเบียนเรียน"
 *   ไปขั้นขึ้นทะเบียนสมาชิกวิสามัญ (ถ้ายังไม่เป็นสมาชิก) แล้วจึงเข้ารับการฝึกอบรม
 * - หลักสูตรอื่น: ชำระค่าลงทะเบียนครั้งเดียวที่ใบสมัคร
 */
export function enroll(application: Application, actor: ApplicationActor, at: string, context: { hasActiveMembership: boolean } = { hasActiveMembership: false }): Application {
  assertCan(actor, application, "enroll");
  if (trainingPlanFor(application)) return move(application, context.hasActiveMembership ? "enrolled" : "membership_pending", actor, at, "enroll");
  return move(application, "awaiting_tuition", actor, at, "enroll");
}

export function cancel(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "cancel");
  return move(application, "cancelled", actor, at, "cancel", note);
}

// ─── การกระทำของเจ้าหน้าที่ ──────────────────────────────────────────────────────

/** ยืนยันการชำระเงินที่รอตรวจสอบ แล้วไปขั้นที่กำหนดไว้ตอนชำระ */
export function verifyPayment(application: Application, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "verify_payment");
  if (application.status === "under_review") {
    const payment = paidPayment(application, "application_fee")!;
    return move(application, "under_review", actor, at, "verify_payment", payment.reference, {
      applicationFeeVerification: { reference: payment.reference, verifiedAt: at, verifiedBy: actor.userName },
    });
  }
  const { paymentReview, ...rest } = application;
  return move(rest, paymentReview?.next ?? "enrolled", actor, at, "verify_payment");
}

export function setFee(application: Application, purpose: "application" | "tuition", amount: number, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "set_fee");
  if (!Number.isFinite(amount) || amount < 0) throw new Error("ยอดเงินไม่ถูกต้อง");
  return {
    ...application,
    fees: { ...application.fees, [purpose]: amount },
    updatedAt: at,
    history: [...application.history, audit(actor, at, "set_fee", { note: `${purpose}: ${amount}` })],
  };
}

export function reviewDocument(application: Application, documentId: string, status: DocumentReviewStatus, actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "review_document");
  if ((status === "rejected" || status === "needs_revision") && !note?.trim()) throw new Error("กรุณาระบุเหตุผล");
  if (!application.documents.some((document) => document.documentId === documentId)) throw new Error("ไม่พบเอกสารนี้");
  return {
    ...application,
    documents: application.documents.map((document) => (
      document.documentId === documentId ? { ...document, status, note: note?.trim() || undefined, reviewedBy: actor.userName, reviewedAt: at } : document
    )),
    updatedAt: at,
    history: [...application.history, audit(actor, at, "review_document", { note: `${documentId}: ${status}${note ? ` (${note.trim()})` : ""}` })],
  };
}

export function requestRevision(application: Application, actor: ApplicationActor, at: string, note: string): Application {
  assertCan(actor, application, "request_revision");
  if (!application.documents.some((document) => document.status === "needs_revision" || document.status === "rejected") && !note.trim()) {
    throw new Error("ระบุเอกสารที่ต้องแก้ไขหรือเหตุผล");
  }
  return move(application, "needs_revision", actor, at, "request_revision", note.trim() || undefined);
}

export function approveEligibility(application: Application, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "approve_eligibility");
  if (!requiredDocumentsApproved(application)) throw new Error("ต้องตรวจเอกสารที่บังคับให้ผ่านครบก่อนอนุมัติสิทธิ์สอบ");
  return move(application, "eligible", actor, at, "approve_eligibility");
}

export function forwardToPresident(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "forward_to_president");
  if (!applicationFeeVerified(application)) throw new Error("กรุณายืนยันการชำระค่าสมัครก่อนส่ง");
  if (!requiredDocumentsApproved(application) ||
      application.documents.some((document) => document.status === "needs_revision" || document.status === "rejected")) {
    throw new Error("ต้องตรวจเอกสารที่บังคับให้ผ่านครบและแก้ไขเอกสารที่ยังมีปัญหาก่อนส่ง");
  }
  return move(application, "awaiting_president", actor, at, "forward_to_president", note?.trim());
}

/** ประธานส่งกลับให้ผู้สมัครแก้ไข — เหตุผลถูกเก็บในประวัติและแสดงในพอร์ทัลผู้สมัคร */
export function returnToStaff(application: Application, actor: ApplicationActor, at: string, reason: string): Application {
  assertCan(actor, application, "return_to_staff", at);
  if (!reason.trim()) throw new Error("กรุณาระบุเหตุผลที่ส่งกลับให้ผู้สมัครแก้ไข");
  return move(application, "needs_revision", actor, at, "return_to_staff", reason.trim());
}

export function approveForPublication(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "approve_for_publication", at);
  return move(application, "president_approved", actor, at, "approve_for_publication", note?.trim());
}

/** ประกาศสิทธิ์สอบ — แนบประกาศรายชื่อ (PDF) และรายละเอียดการสอบเพื่อแจ้งผู้สมัครได้ */
export function publishEligibility(application: Application, actor: ApplicationActor, at: string, announcement?: { file?: FileValue; examDetails: string }): Application {
  assertCan(actor, application, "publish_eligibility");
  if (application.kind === "study") {
    const { paymentReview, ...rest } = application;
    return move(rest, paymentReview?.next ?? "enrolled", actor, at, "publish_eligibility");
  }
  if (!announcement) return move(application, "eligible", actor, at, "publish_eligibility");
  if (!announcement.file || !isPdf(announcement.file)) throw new Error("กรุณาแนบประกาศรายชื่อผู้มีสิทธิ์สอบ (PDF)");
  if (!announcement.examDetails.trim()) throw new Error("กรุณาระบุรายละเอียดการสอบ");
  return move(application, "eligible", actor, at, "publish_eligibility", undefined, {
    eligibilityAnnouncement: { file: announcement.file, examDetails: announcement.examDetails.trim() },
  });
}

export function reject(application: Application, actor: ApplicationActor, at: string, note: string): Application {
  assertCan(actor, application, "reject");
  if (!note.trim()) throw new Error("กรุณาระบุเหตุผล");
  return move(application, "rejected", actor, at, "reject", note.trim());
}

/** ผลคัดเลือกของสถาบัน — สมัครตรงผ่านแล้วเข้าฝึก · สอบคัดเลือกผ่านแล้วจึงสอบกับวิทยาลัย · บันทึกผิดเป็นไม่ผ่าน แก้ได้โดยระบุเหตุผล */
export function recordSelection(application: Application, decision: "passed" | "failed", actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "record_selection");
  if (application.status === "failed" && (decision === "failed" || !note?.trim())) throw new Error("กรุณาระบุเหตุผลการแก้ไขผลเป็นผ่าน");
  const institutionResult = { decision, at, by: actor.userName };
  const text = `${decision === "passed" ? "ผ่าน" : "ไม่ผ่าน"}การคัดเลือกของสถาบันฝึกอบรม${note?.trim() ? ` (${note.trim()})` : ""}`;
  if (decision === "failed") return move(application, "failed", actor, at, "record_selection", text, { institutionResult });
  return move(application, "eligible", actor, at, "record_selection", text, { institutionResult });
}

/** ไม่ผ่าน = ปิดใบสมัครพร้อมเก็บผลสอบไว้ในประวัติ */
export function recordResult(application: Application, decision: "passed" | "failed", actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "record_result");
  return move(application, decision, actor, at, "record_result", note, {
    examResult: { decision, ...(note ? { note } : {}), recordedAt: at, recordedBy: actor.userName },
  });
}

/** แก้ไขผลสอบก่อนสภาฯ พิจารณา/ก่อนลงทะเบียนเรียน — ต้องระบุเหตุผล และเก็บผลเดิมไว้ */
export function reviseResult(application: Application, decision: "passed" | "failed", actor: ApplicationActor, at: string, reason: string): Application {
  assertCan(actor, application, "revise_result");
  if (!reason.trim()) throw new Error("กรุณาระบุเหตุผลการแก้ไขผลสอบ");
  const previous = application.examResult;
  if (previous?.decision === decision) throw new Error("ผลใหม่เหมือนผลเดิม");
  const revisions = [
    ...(previous?.revisions ?? []),
    ...(previous ? [{ decision: previous.decision, ...(previous.note ? { note: previous.note } : {}), recordedAt: previous.recordedAt, recordedBy: previous.recordedBy, reason: reason.trim() }] : []),
  ];
  return move(application, decision, actor, at, "revise_result", reason.trim(), {
    examResult: { decision, recordedAt: at, recordedBy: actor.userName, revisions },
    resultProposal: undefined, // ผลเปลี่ยน ต้องเสนอที่ประชุมใหม่
  });
}

/** สอบหนังสืออนุมัติ: วิทยาลัยรวบรวมรายงานผลสอบเสนอที่ประชุมราชวิทยาลัย */
export function proposeResult(application: Application, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "propose_result");
  return { ...application, resultProposal: { at, by: actor.userName }, updatedAt: at, history: [...application.history, audit(actor, at, "propose_result")] };
}

/**
 * บันทึกผลการพิจารณาของสภาเภสัชกรรม (เลขที่ประชุม เลขที่ประกาศ และไฟล์ประกาศ PDF)
 * อนุมัติ → ส่งต่อทะเบียนสมาชิกสามัญ (คำขอเลื่อนสถานะ) / ไม่อนุมัติ → ปิดใบสมัคร
 */
// TODO(business): หนังสืออนุมัติออกผ่าน e-Service ของสภาเภสัชกรรม — ระบบบันทึกเลขอ้างอิงเท่านั้น
export function recordCouncilApproval(
  application: Application,
  input: Omit<CouncilApproval, "recordedAt" | "recordedBy">,
  actor: ApplicationActor,
  at: string,
): Application {
  assertCan(actor, application, "issue_approval");
  if (!input.meetingNo.trim()) throw new Error("กรุณาระบุเลขที่/ครั้งที่ประชุมสภาฯ");
  if (!input.announcementNo.trim()) throw new Error("กรุณาระบุเลขที่ประกาศสภาฯ");
  if (!input.announcementFile) throw new Error("กรุณาแนบไฟล์ประกาศสภาฯ");
  if (!isPdf(input.announcementFile)) throw new Error("ไฟล์ประกาศสภาฯ ต้องเป็น PDF");
  const letterNo = input.letterNo?.trim();
  const councilApproval: CouncilApproval = {
    decision: input.decision, meetingNo: input.meetingNo.trim(), announcementNo: input.announcementNo.trim(), announcementFile: input.announcementFile,
    ...(letterNo ? { letterNo } : {}), recordedAt: at, recordedBy: actor.userName,
  };
  const note = `ประชุม ${councilApproval.meetingNo} · ประกาศ ${councilApproval.announcementNo}`;
  if (input.decision === "not_approved") {
    return move(application, "approval_denied", actor, at, "council_not_approved", note, { councilApproval });
  }
  return move(application, "approval_issued", actor, at, "council_approved", note, {
    councilApproval,
    ...(letterNo ? { approvalLetterNo: letterNo } : {}),
    membershipUpgradeRequest: { status: "awaiting_payment", requestedAt: at },
  });
}

// ─── ระหว่างการฝึกอบรม ──────────────────────────────────────────────────────────

/** สถาบันส่งผลรายวิชาประจำภาค — ส่งซ้ำก่อนวิทยาลัยรับรอง = แทนฉบับเดิม */
export function submitTermReport(application: Application, courses: TermReport["courses"], actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "submit_term");
  if (courses.length === 0 || courses.some((course) => !course.title.trim())) throw new Error("กรุณาระบุรายวิชาอย่างน้อย 1 วิชา และชื่อวิชาให้ครบ");
  if (courses.some((course) => !(COURSE_GRADES[course.type] as readonly string[]).includes(course.grade))) throw new Error("สัญลักษณ์ผลไม่ตรงกับประเภทรายวิชา");
  const certified = (application.termReports ?? []).filter((report) => report.certifiedAt);
  return {
    ...application,
    termReports: [...certified, { courses: courses.map((course) => ({ ...course, title: course.title.trim() })), submittedAt: at, submittedBy: actor.userName }],
    updatedAt: at,
    history: [...application.history, audit(actor, at, "submit_term", { note: `ภาคที่ ${certified.length + 1}` })],
  };
}

export function certifyTermReport(application: Application, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "certify_term");
  const reports = application.termReports!;
  return {
    ...application,
    termReports: [...reports.slice(0, -1), { ...reports.at(-1)!, certifiedAt: at, certifiedBy: actor.userName }],
    updatedAt: at,
    history: [...application.history, audit(actor, at, "certify_term", { note: `วิทยาลัยรับรองผลการฝึกอบรมภาคที่ ${reports.length}` })],
  };
}

/** สอบของชั้นปีที่ n บันทึกได้เมื่อรายงานผลของชั้นปีก่อนครบแล้ว และเฉพาะผู้จัดสอบ (ราชวิทยาลัยทำแทนได้) */
export function canRecordAssessment(actor: ApplicationActor, application: Application, exam: PlanExam) {
  if (!canActOn(actor, application, "record_assessment") || application.assessments?.[exam.id]?.decision === "passed") return false;
  if ((application.termReports?.length ?? 0) < (exam.year - 1) * 2) return false;
  if (actor.role === "royal_college_staff" || !exam.owner) return true;
  const college = ORGANISATION_LIST.find((organisation) => organisation.id === actor.organisationId)?.kind === "college";
  return college === (exam.owner === "college");
}

export function recordAssessment(application: Application, examId: string, decision: "passed" | "failed", actor: ApplicationActor, at: string): Application {
  const exam = trainingPlanFor(application)?.exams.find((item) => item.id === examId);
  if (!exam || !canRecordAssessment(actor, application, exam)) throw new Error("ยังบันทึกผลสอบนี้ไม่ได้ หรือไม่มีสิทธิ์");
  return {
    ...application,
    assessments: { ...application.assessments, [examId]: { decision, at, by: actor.userName } },
    updatedAt: at,
    history: [...application.history, audit(actor, at, "record_assessment", { note: `ชั้นปีที่ ${exam.year} ${exam.label}: ${decision === "passed" ? "ผ่าน" : "ไม่ผ่าน"}` })],
  };
}

/** วันสุดท้ายนับเป็นวันฝึก: 1 ก.ค. – 30 มิ.ย. = ครบ 1 ปี */
function assertDuration(application: Application, startDate: string, endDate: string, at: string) {
  const end = new Date(endDate);
  const earliest = new Date(startDate);
  if (Number.isNaN(end.getTime()) || Number.isNaN(earliest.getTime())) throw new Error("กรุณาระบุวันเริ่มและวันสิ้นสุดการฝึกอบรม");
  if (endDate > new Date(Date.parse(at) + 7 * 3_600_000).toISOString().slice(0, 10)) throw new Error("การฝึกอบรมยังไม่สิ้นสุด");
  const { months, days, label } = minimumDuration(application);
  earliest.setUTCMonth(earliest.getUTCMonth() + months, earliest.getUTCDate() + days - 1);
  if (end < earliest) throw new Error(`ระยะเวลาฝึกอบรมต้องไม่น้อยกว่า ${label}`);
}

// ─── รายงานผลการฝึกอบรม ─────────────────────────────────────────────────────────

/** สถาบันส่งรายงานได้เมื่อครบเกณฑ์: หลักสูตรระยะสั้นตรวจจากคะแนน · 1 ปี/4 ปี สถาบันยืนยันว่าเรียนครบและผ่านการประเมิน */
export function submitCompletionReport(application: Application, actor: ApplicationActor, at: string, criteria: { startDate: string; endDate: string } & ({ scores: CompletionScores } | { confirmed: boolean }), note?: string): Application {
  assertCan(actor, application, "submit_report");
  assertDuration(application, criteria.startDate, criteria.endDate, at);
  const plan = trainingPlanFor(application);
  if (plan) {
    const certified = application.termReports?.filter((report) => report.certifiedAt).length ?? 0;
    if (certified < plan.terms) throw new Error(`วิทยาลัยรับรองผลประจำภาคแล้ว ${certified} จาก ${plan.terms} ภาค`);
    const missing = plan.exams.find((exam) => application.assessments?.[exam.id]?.decision !== "passed");
    if (missing) throw new Error(`ยังไม่ผ่าน${missing.label} ชั้นปีที่ ${missing.year}`);
  }
  const scores = "scores" in criteria ? criteria.scores : undefined;
  if (application.kind === "study") {
    for (const { key, label, min } of COMPLETION_SCORES) {
      const score = scores?.[key];
      if (score === undefined || !(score >= min && score <= 100)) throw new Error(`${label} ต้องไม่น้อยกว่าร้อยละ ${min}`);
    }
  } else if (!("confirmed" in criteria && criteria.confirmed)) {
    throw new Error("กรุณายืนยันว่าผู้เข้ารับการฝึกอบรมครบตามเกณฑ์ของหลักสูตร");
  }
  return {
    ...application,
    completionReport: { submittedAt: at, submittedBy: actor.userName, startDate: criteria.startDate, endDate: criteria.endDate, ...(scores ? { scores } : {}) },
    updatedAt: at,
    history: [...application.history, audit(actor, at, "submit_report", note ? { note } : {})],
  };
}

function reportStep(application: Application, action: "propose_report" | "endorse_report" | "forward_report", patch: Partial<CompletionReport>, actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, action, at);
  return {
    ...application,
    completionReport: { ...application.completionReport!, ...patch },
    updatedAt: at,
    history: [...application.history, audit(actor, at, action, note ? { note } : {})],
  };
}

export function proposeCompletionReport(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  return reportStep(application, "propose_report", { proposedAt: at, proposedBy: actor.userName }, actor, at, note);
}

/** ประธานส่งรายงานกลับ: สถาบันต้องส่งใหม่ทั้งฉบับ — เก็บผลเดิมไว้ในประวัติ */
export function returnCompletionReport(application: Application, actor: ApplicationActor, at: string, note: string): Application {
  assertCan(actor, application, "return_report", at);
  if (!note.trim()) throw new Error("กรุณาระบุข้อสอบถามหรือประเด็นที่ต้องแก้ไข");
  return move(application, "enrolled", actor, at, "return_report", `${note.trim()} (รายงานเดิม: ${completionReportSummary(application.completionReport!)})`, { completionReport: undefined });
}

export function endorseCompletionReport(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  return reportStep(application, "endorse_report", { endorsedAt: at, endorsedBy: actor.userName }, actor, at, note);
}

export function forwardCompletionReport(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  return reportStep(application, "forward_report", { forwardedAt: at, forwardedBy: actor.userName }, actor, at, note);
}

export function certifyCompletion(application: Application, input: { meetingNo: string; announcementNo: string; announcementFile?: FileValue }, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "certify_completion");
  const meetingNo = input.meetingNo.trim();
  if (!meetingNo) throw new Error("กรุณาระบุครั้งที่ประชุมราชวิทยาลัย");
  const announcementNo = input.announcementNo.trim();
  if (!announcementNo) throw new Error("กรุณาระบุเลขที่ประกาศรับรองรายชื่อ");
  if (!input.announcementFile) throw new Error("กรุณาแนบไฟล์ประกาศรับรองรายชื่อ");
  if (!isPdf(input.announcementFile)) throw new Error("ไฟล์ประกาศรับรองรายชื่อต้องเป็น PDF");
  return move(application, "completed", actor, at, "certify_completion", `ประชุม ${meetingNo} · ประกาศ ${announcementNo}`, {
    completionReport: { ...application.completionReport!, meetingNo, announcementNo, announcementFile: input.announcementFile, certifiedAt: at, certifiedBy: actor.userName },
  });
}

// ─── ที่นั่ง ──────────────────────────────────────────────────────────────────

/** ที่นั่งคงเหลือของสถาบัน/รอบ — undefined เมื่อยังไม่มีการประกาศจำนวนที่นั่ง */
export function seatsLeft(
  capacity: number | undefined,
  applications: readonly Application[],
  target: { offeringId: string; institutionId?: string; roundId?: string },
): number | undefined {
  if (capacity === undefined) return undefined;
  const taken = applications.filter((application) => (
    application.offeringId === target.offeringId &&
    (application.institutionId ?? "") === (target.institutionId ?? "") &&
    (application.roundId ?? "") === (target.roundId ?? "") &&
    !closedStatuses.includes(application.status)
  )).length;
  return Math.max(0, capacity - taken);
}

// ─── ทะเบียนสมาชิก ──────────────────────────────────────────────────────────────

export type RegistryTarget = "ordinary" | "extraordinary";

const paidPayment = (application: Application, purpose: PaymentPurpose) =>
  application.payments.find((payment) => payment.purpose === purpose && payment.status === "paid");

export function membershipFeePaid(application: Application) {
  return Boolean(paidPayment(application, "membership"));
}

/** ใบสมัครนี้รอขึ้นทะเบียนสมาชิกประเภทใด — undefined เมื่อไม่อยู่ในคิว */
export function registryTargetOf(application: Application): RegistryTarget | undefined {
  if (application.status === "approval_issued" && application.membershipUpgradeRequest && application.membershipUpgradeRequest.status !== "registered") return "ordinary";
  if (application.status === "membership_pending") return "extraordinary";
  return undefined;
}

/** การชำระค่าสมาชิกที่ครบตามอัตรา — undefined เมื่อยังไม่ชำระหรือชำระไม่ครบ */
export function registrationPaid(application: Application, target: RegistryTarget) {
  const payment = paidPayment(application, target === "ordinary" ? "membership_upgrade" : "membership");
  const fee = target === "ordinary" ? membershipPolicy.ordinaryFee : membershipPolicy.extraordinaryFee;
  return payment !== undefined && payment.amount >= fee ? payment : undefined;
}

/**
 * เจ้าหน้าที่ราชวิทยาลัยอนุมัติขึ้นทะเบียนสมาชิก — คืนทั้งใบสมัครและทะเบียนสมาชิกที่อัปเดตแล้ว (ผู้เรียกบันทึกทั้งคู่)
 * - วิสามัญ: ขึ้นทะเบียนใหม่ / ต่ออายุผู้ขาดสมาชิกภาพ แล้วใบสมัครเป็น "ลงทะเบียนเรียนแล้ว"
 * - สามัญ: เลื่อนจากวิสามัญ โดยอ้างอิงเลขหนังสืออนุมัติ/ประกาศสภาฯ
 */
export function approveMembershipRegistration(
  application: Application,
  member: MembershipRecord,
  target: RegistryTarget,
  actor: ApplicationActor,
  at: string,
): { application: Application; member: MembershipRecord } {
  assertCan(actor, application, "approve_registration");
  if (registryTargetOf(application) !== target) throw new Error("ใบสมัครนี้ไม่ได้รอขึ้นทะเบียนสมาชิกประเภทนี้");
  if (member.memberId !== application.applicantId) throw new Error("ทะเบียนสมาชิกไม่ตรงกับผู้สมัคร");
  const payment = registrationPaid(application, target);
  if (!payment) throw new Error("ผู้สมัครยังชำระค่าสมาชิกไม่ครบ — อนุมัติขึ้นทะเบียนไม่ได้");
  const input = { paidAt: at, paymentReference: payment.reference, actor: { userId: actor.userId, userName: actor.userName, role: actor.role } };
  const before = effectiveMembershipStatus(member, at);
  let next: MembershipRecord;
  if (target === "ordinary") {
    const evidence = application.councilApproval?.letterNo?.trim() || application.councilApproval?.announcementNo;
    next = upgradeToOrdinary(member, { ...input, ...(evidence ? { evidenceReference: evidence } : {}) });
  } else if (before === "lapsed") {
    next = renewExtraordinary(member, input);
  } else if (before === "none") {
    next = registerExtraordinary(member, input);
  } else {
    next = member; // เป็นสมาชิกที่ยังมีผลอยู่แล้ว (ขึ้นทะเบียนจากใบสมัครอื่นระหว่างรอ) — ไม่ขึ้นทะเบียนซ้ำ
  }
  const note = `${membershipStatusLabel[before]} → ${membershipStatusLabel[effectiveMembershipStatus(next, at)]} (${payment.reference})`;
  const updated: Application = target === "extraordinary"
    ? move(application, "enrolled", actor, at, "approve_registration", note)
    : {
      ...application,
      membershipUpgradeRequest: { ...application.membershipUpgradeRequest!, status: "registered" },
      updatedAt: at,
      history: [...application.history, audit(actor, at, "approve_registration", { note })],
    };
  return { application: updated, member: next };
}
