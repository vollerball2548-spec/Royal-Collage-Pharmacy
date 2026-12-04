import {
  effectiveMembershipStatus,
  membershipPolicy,
  membershipStatusLabel,
  registerExtraordinary,
  renewExtraordinary,
  upgradeToOrdinary,
  type MembershipRecord,
} from "@/roles/shared/features/membership/model";
import { organisationContains, ORGANISATION_LIST } from "@/roles/shared/features/roles/access-model";
import { allFields, checkedEvidenceItems, isPdf, isRequired, isVisible, validateForm, visibleDocumentFields } from "@/domain/forms/evaluate";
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
  TermReport,
  PaymentPurpose,
  PaymentRecord,
} from "./model";
import { closedStatuses, COMPLETION_SCORES } from "./model";
import type { PaymentResult } from "@/data/payments/adapter";
import { demoFee } from "./demo-fees";
import { COURSE_GRADES, minimumDuration, trainingPlanFor, type PlanExam } from "@/domain/training/plan";

/**
 * Workflow แยก 3 เส้นทาง
 * ทุกเส้นทางผ่านการอนุมัติผู้สมัครชุดเดียวกัน (Flowchart วิทยาลัย ข้อ 1):
 *   ชำระ → ตรวจเอกสาร (↔ แก้ไข) → เสนอประธานวิทยาลัย (↔ มีข้อสอบถาม กลับมาตรวจ) → ประธานอนุมัติ → เจ้าหน้าที่บันทึกผลและแจ้งผู้สมัคร
 * - study:          อนุมัติผู้สมัคร → (Credit Bank: รอขึ้นทะเบียนวิสามัญ) → ฝึกอบรม → สำเร็จ
 *                   (สถาบันที่มีสอบคัดเลือก: อนุมัติผู้สมัคร → ประกาศรายชื่อ → สถาบันบันทึกผล)
 * - entrance_exam:  อนุมัติผู้สมัคร → ประกาศรายชื่อ → สัมภาษณ์กับสถาบัน → สอบกับวิทยาลัย → ผ่าน/ไม่ผ่าน
 *                   → ผ่าน: ลงทะเบียน + ชำระค่าเรียน → วิสามัญ → ลงทะเบียนเรียน
 * - approval_exam:  อนุมัติผู้สมัคร → จัดสอบ → ผ่าน/ไม่ผ่าน
 *                   → ผ่าน: วิทยาลัยเสนอผลต่อที่ประชุมราชวิทยาลัย → สภาฯ พิจารณา (เลขที่ประชุม/ประกาศ) → อนุมัติ: คำขอเลื่อนเป็นสมาชิกสามัญ
 *
 * สิทธิ์ (ตาม Flowchart การดำเนินการศึกษาของวิทยาลัย):
 * - ประธานวิทยาลัย: อนุมัติผู้สมัคร และรับรองรายงานผล — เจ้าหน้าที่ทำแทนไม่ได้ (ประธานราชวิทยาลัยทำแทนวิทยาลัยใต้สังกัดได้)
 * - เจ้าหน้าที่ราชวิทยาลัย: ทุกงานเจ้าหน้าที่ และเป็นผู้เดียวที่บันทึกมติที่ประชุม/สภาฯ และออกประกาศรับรอง
 * - เจ้าหน้าที่สถาบัน / วิทยาลัย (Role เดียวกัน institution_admin) แยกด้วยขอบเขตองค์กร:
 *   · ระดับวิทยาลัย: ตรวจเอกสาร เสนอประธาน บันทึกผลอนุมัติ ประกาศผลสอบ และเสนอ/ส่งต่อรายงานผลของวิทยาลัยตน
 *   · ระดับสถาบัน: ตรวจเอกสาร เสนอประธาน และบันทึกผลอนุมัติของสถาบันตน และส่งรายงานผล — ไม่บันทึกผลสอบ
 */
// TODO(business): flow ใหม่ให้ชำระค่าสมัครก่อนเจ้าหน้าที่ตรวจ — หากตรวจแล้วไม่ผ่านจะคืนเงินหรือไม่ ยังไม่มีระเบียบ

export type ApplicantAction = "save_draft" | "submit" | "pay" | "resubmit" | "enroll" | "cancel";
export type StaffAction = "set_fee" | "review_document" | "request_revision" | "propose_president" | "president_return" | "president_approve" | "approve_eligibility" | "reject" | "record_selection" | "record_result" | "revise_result" | "propose_result" | "issue_approval" | "approve_registration" | "verify_payment" | "submit_term" | "certify_term" | "record_assessment" | "submit_report" | "propose_report" | "endorse_report" | "forward_report" | "certify_completion";
export type ApplicationAction = ApplicantAction | StaffAction;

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
  propose_president: "เสนอประธานวิทยาลัย",
  president_return: "มีข้อสอบถาม / ส่งกลับให้แก้ไข",
  president_approve: "ประธานอนุมัติผู้สมัคร",
  approve_eligibility: "บันทึกผลอนุมัติและแจ้งผู้สมัคร",
  reject: "ไม่อนุมัติ",
  record_selection: "บันทึกผลคัดเลือกของสถาบัน",
  record_result: "บันทึกผลสอบ",
  revise_result: "แก้ไขผลสอบ",
  propose_result: "เสนอผลสอบต่อที่ประชุมราชวิทยาลัย",
  issue_approval: "บันทึกผลอนุมัติหนังสืออนุมัติ (สภาฯ)",
  approve_registration: "อนุมัติขึ้นทะเบียนสมาชิก",
  submit_term: "ส่งผลการฝึกอบรมประจำภาค",
  certify_term: "รับรองผลการฝึกอบรมประจำภาค",
  record_assessment: "บันทึกผลสอบประเมินรายชั้นปี",
  submit_report: "ส่งรายงานผลการฝึกอบรมไปยังวิทยาลัย",
  propose_report: "เสนอรายงานผลต่อประธานวิทยาลัย",
  endorse_report: "ประธานรับรองรายงานผล",
  forward_report: "ส่งรายงานผลที่รับรองแล้วให้ราชวิทยาลัย",
  certify_completion: "ออกประกาศรับรองรายชื่อ",
};

const APPLICANT_ACTIONS: readonly ApplicationAction[] = ["save_draft", "submit", "pay", "resubmit", "enroll", "cancel"];

/** ขั้นอนุมัติผู้สมัคร ใช้ร่วมกันทุกเส้นทาง */
const ADMISSION_STEPS = {
  resubmit: ["needs_revision"],
  review_document: ["under_review", "needs_revision"], request_revision: ["under_review"], reject: ["under_review", "needs_revision"],
  propose_president: ["under_review"], president_return: ["president_review"], president_approve: ["president_review"],
  approve_eligibility: ["president_approved"],
} as const satisfies Partial<Record<ApplicationAction, readonly ApplicationStatus[]>>;

/** ขั้นรายงานผล ใช้ร่วมกันทุกหลักสูตรที่มีการฝึกอบรม */
const REPORT_ACTIONS = {
  submit_report: ["enrolled"], propose_report: ["enrolled"], endorse_report: ["enrolled"], forward_report: ["enrolled"], certify_completion: ["enrolled"],
} as const satisfies Partial<Record<ApplicationAction, readonly ApplicationStatus[]>>;

const allowedFrom: Readonly<Record<ApplicationKind, Partial<Record<ApplicationAction, readonly ApplicationStatus[]>>>> = {
  study: {
    ...ADMISSION_STEPS, ...REPORT_ACTIONS,
    save_draft: ["draft"], submit: ["draft"], pay: ["awaiting_payment", "membership_pending"], cancel: ["draft", "awaiting_payment"],
    set_fee: ["awaiting_payment"], approve_registration: ["membership_pending"], verify_payment: ["payment_review"], record_selection: ["eligible", "failed"],
  },
  entrance_exam: {
    ...ADMISSION_STEPS, ...REPORT_ACTIONS,
    save_draft: ["draft"], submit: ["draft"], pay: ["awaiting_payment", "awaiting_tuition", "membership_pending", "enrolled"], cancel: ["draft", "awaiting_payment"],
    enroll: ["passed"], record_selection: ["eligible", "failed"],
    submit_term: ["enrolled"], certify_term: ["enrolled"], record_assessment: ["enrolled"],
    set_fee: ["awaiting_payment", "passed"], record_result: ["eligible"], revise_result: ["passed", "failed"],
    approve_registration: ["membership_pending"], verify_payment: ["payment_review"],
  },
  approval_exam: {
    ...ADMISSION_STEPS,
    save_draft: ["draft"], submit: ["draft"], pay: ["awaiting_payment", "approval_issued"], cancel: ["draft", "awaiting_payment"],
    set_fee: ["awaiting_payment"], record_result: ["eligible"], revise_result: ["passed", "failed"], propose_result: ["passed"], issue_approval: ["passed"],
    approve_registration: ["approval_issued"],
  },
};

/** ตรวจเอกสาร/คุณสมบัติ เสนอประธาน และบันทึกผลอนุมัติ — เจ้าหน้าที่สถาบันหรือวิทยาลัย */
const ELIGIBILITY_ACTIONS: readonly ApplicationAction[] = ["review_document", "request_revision", "propose_president", "approve_eligibility", "reject"];
/** งานของเจ้าหน้าที่วิทยาลัยเท่านั้น (สถาบันทำไม่ได้) */
const COLLEGE_ACTIONS: readonly ApplicationAction[] = ["record_result", "revise_result", "propose_result", "certify_term", "propose_report", "forward_report"];
/** งานของสถาบันฝึกอบรมเท่านั้น (วิทยาลัยทำไม่ได้) */
const INSTITUTION_ACTIONS: readonly ApplicationAction[] = ["record_selection", "submit_term", "submit_report"];
/** ผู้จัดสอบต่างกันตามการสอบ — ตรวจเพิ่มที่ canRecordAssessment */
const SHARED_ACTIONS: readonly ApplicationAction[] = ["record_assessment"];
const PRESIDENT_ACTIONS: readonly ApplicationAction[] = ["president_return", "president_approve", "endorse_report"];

/** ขั้นที่อยู่ในสถานะเดียวกันต้องทำตามลำดับ — ใบสมัครยังเป็น enrolled จนกว่าจะประกาศรับรอง */
function stepReady(application: Application, action: ApplicationAction) {
  const report = application.completionReport;
  const lastTerm = application.termReports?.at(-1);
  switch (action) {
    case "record_selection": return application.status === "failed" ? application.institutionResult?.decision === "failed" : application.institutionResult?.decision !== "passed";
    case "record_result": return application.kind !== "entrance_exam" || application.institutionResult?.decision === "passed";
    case "revise_result": return application.institutionResult?.decision !== "failed";
    // ส่งซ้ำเพื่อแก้ไขได้จนกว่าวิทยาลัยจะรับรอง
    case "submit_term": return Boolean(trainingPlanFor(application) && !report && ((lastTerm && !lastTerm.certifiedAt) || paidTerms(application) > (application.termReports?.length ?? 0)));
    case "certify_term": return Boolean(lastTerm && !lastTerm.certifiedAt);
    case "record_assessment": return Boolean(trainingPlanFor(application) && !report);
    case "submit_report": return !report;
    case "propose_report": return Boolean(report && !report.proposedAt && !report.endorsedAt);
    case "endorse_report": return Boolean(report?.proposedAt && !report.endorsedAt);
    case "forward_report": return Boolean(report?.endorsedAt && !report.forwardedAt);
    case "certify_completion": return Boolean(report?.forwardedAt);
    case "propose_result": return !application.resultProposal;
    case "issue_approval": return Boolean(application.resultProposal);
    default: return true;
  }
}

export function isEligibilityAction(action: ApplicationAction) {
  return ELIGIBILITY_ACTIONS.includes(action);
}

/** วิทยาลัยเจ้าของใบสมัคร (องค์กรประเภท college ที่ code ตรงกับ collegeCode) */
export function applicationCollegeOrganisationId(application: Pick<Application, "collegeCode">) {
  return ORGANISATION_LIST.find((organisation) => organisation.kind === "college" && organisation.code === application.collegeCode)?.id;
}

export function canActOn(actor: ApplicationActor, application: Application, action: ApplicationAction) {
  const from = allowedFrom[application.kind][action];
  if (!from || !from.includes(application.status) || !stepReady(application, action)) return false;
  if (APPLICANT_ACTIONS.includes(action)) {
    return actor.role === "student" && actor.userId === application.applicantId;
  }
  const scope = ORGANISATION_LIST.find((organisation) => organisation.id === actor.organisationId);
  const owner = applicationCollegeOrganisationId(application);
  if (PRESIDENT_ACTIONS.includes(action)) {
    return actor.role === "president" && Boolean(scope && owner && organisationContains(scope, owner));
  }
  if (actor.role === "royal_college_staff") return true;
  // มติที่ประชุม/สภาฯ ค่าธรรมเนียม ทะเบียนสมาชิก และประกาศรับรอง — เจ้าหน้าที่ราชวิทยาลัยเท่านั้น
  if (![ELIGIBILITY_ACTIONS, COLLEGE_ACTIONS, INSTITUTION_ACTIONS, SHARED_ACTIONS].some((actions) => actions.includes(action))) return false;
  if (!scope) return false;
  // เจ้าหน้าที่สถาบัน/วิทยาลัย (role เดียวกัน): ขอบเขตองค์กรกำหนดสิ่งที่ทำได้
  if (actor.role !== "institution_admin") return false;
  if (scope.kind === "college") {
    // ระดับวิทยาลัย: เฉพาะใบสมัครของวิทยาลัยตน (รายงานผลต้นทางเป็นหน้าที่ของสถาบัน)
    return !INSTITUTION_ACTIONS.includes(action) && Boolean(owner && organisationContains(scope, owner));
  }
  // ระดับสถาบัน: เฉพาะใบสมัครที่เลือกสถาบันตน
  if (COLLEGE_ACTIONS.includes(action) || !application.institutionId) return false;
  return organisationContains(scope, application.institutionId);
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

function assertCan(actor: ApplicationActor, application: Application, action: ApplicationAction) {
  if (!canActOn(actor, application, action)) {
    throw new Error(`ไม่สามารถ "${actionLabel[action]}" ได้ในสถานะปัจจุบัน หรือไม่มีสิทธิ์`);
  }
}

// ─── เอกสาร ────────────────────────────────────────────────────────────────────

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
    const sameFile = before?.file?.name === file?.name && before?.file?.uploadedAt === file?.uploadedAt;
    return sameFile && before
      ? { ...before, label, required }
      : { documentId, label, required, ...(file ? { file } : {}), status: "pending" as const };
  });
}

export function requiredDocumentsApproved(application: Application) {
  return application.documents.every((document) => !document.required || (document.file && document.status === "approved"));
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
    case "enrolled": {
      // ค่าลงทะเบียนภาคถัดไปเปิดให้ชำระเมื่อสถาบันส่งผลของภาคก่อนแล้ว
      const plan = trainingPlanFor(application);
      const paid = paidTerms(application);
      return plan && !application.completionReport && paid < plan.terms && paid <= (application.termReports?.length ?? 0) ? fee("tuition", "tuition") : undefined;
    }
    default:
      return undefined;
  }
}

/** จำนวนภาคที่ชำระค่าลงทะเบียนแล้ว */
export function paidTerms(application: Application) {
  return application.payments.filter((payment) => payment.purpose === "tuition" && payment.status === "paid").length;
}

/** บันทึกผลชำระจาก Payment Adapter แล้วเลื่อนสถานะ */
export function recordPayment(
  application: Application,
  result: PaymentResult & { reference: string; amount: number },
  actor: ApplicationActor,
  context: { hasActiveMembership: boolean },
): Application {
  assertCan(actor, application, "pay");
  const due = amountDue(application);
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
      // ทุกเส้นทางเข้าสู่การตรวจเอกสารและคุณสมบัติ (สถานะ "รอตรวจสอบ ไม่เกิน 7 วัน")
      return move(withPayment, "under_review", actor, at, "pay", payment.reference, application.kind === "study"
        ? { paymentReview: { next: creditBank && !context.hasActiveMembership ? "membership_pending" : "enrolled", paidAt: at } }
        : {});
    case "tuition":
      if (application.status === "enrolled") {
        return { ...withPayment, updatedAt: at, history: [...application.history, audit(actor, at, "pay_tuition", { note: `ภาคที่ ${paidTerms(withPayment)} · ${payment.reference}` })] };
      }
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

export function resubmit(application: Application, template: FormTemplate, answers: FormAnswers, actor: ApplicationActor, at: string, reply?: string): Application {
  assertCan(actor, application, "resubmit");
  const documents = syncDocuments(template, answers, application.context, application.documents);
  if (documents.some((document) => document.status === "needs_revision" || document.status === "rejected")) {
    throw new Error("กรุณาแนบไฟล์ใหม่แทนเอกสารที่ขอให้แก้ไขก่อนส่ง");
  }
  return move({ ...application, answers, documents }, "under_review", actor, at, "resubmit", reply?.trim() || undefined);
}

export function enroll(application: Application, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "enroll");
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
  // ใบสมัครตรงที่ชำระไว้ก่อนมีขั้นประธานวิทยาลัย: เข้าสู่การตรวจเอกสารตามขั้นตอนปัจจุบัน
  if (application.kind === "study") return move(application, "under_review", actor, at, "verify_payment");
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

/** เอกสารครบและชำระค่าสมัครแล้วเท่านั้นจึงเสนอประธานได้ */
export function proposeToPresident(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "propose_president");
  if (!requiredDocumentsApproved(application)) throw new Error("ต้องตรวจเอกสารที่บังคับให้ผ่านครบก่อนเสนอประธานวิทยาลัย");
  if (!paidPayment(application, "application_fee")) throw new Error("ยังไม่พบการชำระเงินของใบสมัครนี้");
  return move(application, "president_review", actor, at, "propose_president", note?.trim() || undefined);
}

/** มีข้อสอบถาม/ต้องแก้ไข: กลับไปให้เจ้าหน้าที่ติดต่อผู้สมัคร แล้วเสนอประธานอีกครั้ง */
export function presidentReturn(application: Application, actor: ApplicationActor, at: string, note: string): Application {
  assertCan(actor, application, "president_return");
  if (!note.trim()) throw new Error("กรุณาระบุข้อสอบถามหรือประเด็นที่ต้องแก้ไข");
  return move(application, "under_review", actor, at, "president_return", note.trim());
}

export function presidentApprove(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "president_approve");
  return move(application, "president_approved", actor, at, "president_approve", note?.trim() || undefined);
}

/** บันทึกผลที่ประธานอนุมัติ: ผู้สมัครสอบต้องแนบประกาศรายชื่อและรายละเอียดการสอบ · สมัครตรงที่สถาบันไม่จัดสอบคัดเลือกไปขั้นถัดไปทันที */
export function approveEligibility(application: Application, actor: ApplicationActor, at: string, announcement?: { file?: FileValue; examDetails: string }): Application {
  assertCan(actor, application, "approve_eligibility");
  if (application.kind === "study" && !announcement?.file && !announcement?.examDetails.trim()) {
    const { paymentReview, ...rest } = application;
    return move(rest, paymentReview?.next ?? "enrolled", actor, at, "approve_eligibility");
  }
  if (!announcement?.file || !isPdf(announcement.file)) throw new Error("กรุณาแนบประกาศรายชื่อผู้มีสิทธิ์สอบ (PDF)");
  if (!announcement.examDetails.trim()) throw new Error("กรุณาระบุรายละเอียดการสอบ");
  return move(application, "eligible", actor, at, "approve_eligibility", undefined, {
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
  if (application.kind === "entrance_exam") return move(application, "eligible", actor, at, "record_selection", text, { institutionResult });
  const { paymentReview, ...rest } = application;
  return move(rest, paymentReview?.next ?? "enrolled", actor, at, "record_selection", text, { institutionResult });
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
  assertCan(actor, application, action);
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
