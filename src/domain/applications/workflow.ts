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
  CouncilApproval,
  DocumentReviewStatus,
  PaymentPurpose,
  PaymentRecord,
} from "./model";
import { closedStatuses } from "./model";
import type { PaymentResult } from "@/data/payments/adapter";
import { demoFee } from "./demo-fees";

/**
 * Workflow แยก 3 เส้นทาง
 * - study:          ร่าง → รอชำระ → (Credit Bank: รอขึ้นทะเบียนวิสามัญ) → ลงทะเบียนเรียน → สำเร็จ
 * - entrance_exam:  ร่าง → รอชำระค่าสมัคร → ตรวจ (↔ แก้ไข) → ประกาศรายชื่อ → ผ่าน/ไม่ผ่าน
 *                   → ผ่าน: ลงทะเบียน + ชำระค่าเรียน → วิสามัญ → ลงทะเบียนเรียน
 * - approval_exam:  ร่าง → รอชำระค่าสมัคร → ตรวจเอกสาร (↔ แก้ไข) → จัดสอบ → ผ่าน/ไม่ผ่าน
 *                   → ผ่าน: สภาฯ พิจารณา (เลขที่ประชุม/ประกาศ) → อนุมัติ: คำขอเลื่อนเป็นสมาชิกสามัญ
 *
 * สิทธิ์ (ตามประชุมล่าสุด):
 * - เจ้าหน้าที่ราชวิทยาลัย: ทุกอย่าง และเป็นผู้เดียวที่บันทึก/แก้ไขผลสอบและผลอนุมัติของสภาฯ
 * - เจ้าหน้าที่สถาบัน / วิทยาลัย (Role เดียวกัน institution_admin) แยกด้วยขอบเขตองค์กร:
 *   · ระดับวิทยาลัย: ตรวจเอกสาร/คุณสมบัติ อนุมัติสิทธิ์สอบ (เฉพาะใบสมัครสอบของวิทยาลัยตน) และเห็นชอบรายงานผล
 *   · ระดับสถาบัน: ตรวจเอกสารและอนุมัติสิทธิ์สอบของสถาบันตน และส่งรายงานผล — ไม่บันทึกผลสอบ
 * - รายงานผลการฝึกอบรม (ทุกหลักสูตร): สถาบันส่งรายงาน → วิทยาลัยเห็นชอบ → ราชวิทยาลัยประกาศรับรอง (แทนการกด "สำเร็จการอบรม" ครั้งเดียว)
 */
// TODO(business): flow ใหม่ให้ชำระค่าสมัครก่อนเจ้าหน้าที่ตรวจ — หากตรวจแล้วไม่ผ่านจะคืนเงินหรือไม่ ยังไม่มีระเบียบ

export type ApplicantAction = "save_draft" | "submit" | "pay" | "resubmit" | "enroll" | "cancel";
export type StaffAction = "set_fee" | "review_document" | "request_revision" | "approve_eligibility" | "reject" | "record_result" | "revise_result" | "issue_approval" | "approve_registration" | "verify_payment" | "submit_report" | "endorse_report" | "certify_completion";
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
  approve_eligibility: "อนุมัติสิทธิ์สอบ / ประกาศรายชื่อ",
  reject: "ไม่อนุมัติ",
  record_result: "บันทึกผลสอบ",
  revise_result: "แก้ไขผลสอบ",
  issue_approval: "บันทึกผลอนุมัติหนังสืออนุมัติ (สภาฯ)",
  approve_registration: "อนุมัติขึ้นทะเบียนสมาชิก",
  submit_report: "ส่งรายงานผลการฝึกอบรมไปยังวิทยาลัย",
  endorse_report: "วิทยาลัยเห็นชอบรายงานผล",
  certify_completion: "ออกประกาศรับรองรายชื่อ",
};

const APPLICANT_ACTIONS: readonly ApplicationAction[] = ["save_draft", "submit", "pay", "resubmit", "enroll", "cancel"];

const allowedFrom: Readonly<Record<ApplicationKind, Partial<Record<ApplicationAction, readonly ApplicationStatus[]>>>> = {
  study: {
    save_draft: ["draft"], submit: ["draft"], pay: ["awaiting_payment", "membership_pending"], cancel: ["draft", "awaiting_payment"],
    set_fee: ["awaiting_payment"], approve_registration: ["membership_pending"], verify_payment: ["payment_review"],
    submit_report: ["enrolled"], endorse_report: ["enrolled"], certify_completion: ["enrolled"],
  },
  entrance_exam: {
    save_draft: ["draft"], submit: ["draft"], pay: ["awaiting_payment", "awaiting_tuition", "membership_pending"], cancel: ["draft", "awaiting_payment"],
    resubmit: ["needs_revision"], enroll: ["passed"],
    set_fee: ["awaiting_payment", "passed"], review_document: ["under_review", "needs_revision"], request_revision: ["under_review"],
    approve_eligibility: ["under_review"], reject: ["under_review", "needs_revision"], record_result: ["eligible"], revise_result: ["passed", "failed"],
    approve_registration: ["membership_pending"], verify_payment: ["payment_review"],
    submit_report: ["enrolled"], endorse_report: ["enrolled"], certify_completion: ["enrolled"],
  },
  approval_exam: {
    save_draft: ["draft"], submit: ["draft"], pay: ["awaiting_payment", "approval_issued"], cancel: ["draft", "awaiting_payment"],
    resubmit: ["needs_revision"],
    set_fee: ["awaiting_payment"], review_document: ["under_review", "needs_revision"], request_revision: ["under_review"],
    approve_eligibility: ["under_review"], reject: ["under_review", "needs_revision"], record_result: ["eligible"], revise_result: ["passed", "failed"], issue_approval: ["passed"],
    approve_registration: ["approval_issued"],
  },
};

/**
 * สิทธิ์: ผู้สมัครทำได้เฉพาะใบสมัครของตน; เจ้าหน้าที่ราชวิทยาลัยดำเนินการได้ทุกใบ;
 * Institution Admin ดำเนินการได้เฉพาะใบสมัครที่เลือกสถาบันของตน
 */
/** ตรวจเอกสาร/คุณสมบัติ และอนุมัติสิทธิ์สอบ */
const ELIGIBILITY_ACTIONS: readonly ApplicationAction[] = ["review_document", "request_revision", "approve_eligibility", "reject"];

/** ขั้นรายงานผลต้องทำตามลำดับ — สถานะใบสมัครยังเป็น enrolled จนกว่าจะประกาศรับรอง */
function reportStepReady(application: Application, action: ApplicationAction) {
  const report = application.completionReport;
  if (action === "submit_report") return !report;
  if (action === "endorse_report") return Boolean(report && !report.endorsedAt);
  if (action === "certify_completion") return Boolean(report?.endorsedAt);
  return true;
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
  if (!from || !from.includes(application.status) || !reportStepReady(application, action)) return false;
  if (APPLICANT_ACTIONS.includes(action)) {
    return actor.role === "student" && actor.userId === application.applicantId;
  }
  if (actor.role === "royal_college_staff") return true;
  // ผลสอบ ผลอนุมัติของสภาฯ ค่าธรรมเนียม และประกาศรับรอง — เจ้าหน้าที่ราชวิทยาลัยเท่านั้น
  if (!ELIGIBILITY_ACTIONS.includes(action) && action !== "submit_report" && action !== "endorse_report") return false;
  const scope = ORGANISATION_LIST.find((organisation) => organisation.id === actor.organisationId);
  if (!scope) return false;
  // เจ้าหน้าที่สถาบัน/วิทยาลัย (role เดียวกัน): ขอบเขตองค์กรกำหนดสิ่งที่ทำได้
  if (actor.role !== "institution_admin") return false;
  if (scope.kind === "college") {
    // ระดับวิทยาลัย: ตรวจ/อนุมัติสิทธิ์สอบเฉพาะใบสมัครสอบของวิทยาลัยตน และเห็นชอบรายงานผล (ไม่ส่งรายงานเอง)
    const owner = applicationCollegeOrganisationId(application);
    if (action === "submit_report" || (action !== "endorse_report" && application.kind === "study")) return false;
    return Boolean(owner && organisationContains(scope, owner));
  }
  // ระดับสถาบัน: เฉพาะใบสมัครที่เลือกสถาบันตน · ส่งรายงานผลได้ แต่เห็นชอบรายงานไม่ได้
  if (action === "endorse_report" || !application.institutionId) return false;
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
    default:
      return undefined;
  }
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
      if (application.kind === "study") return review(creditBank && !context.hasActiveMembership ? "membership_pending" : "enrolled");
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

export function resubmit(application: Application, template: FormTemplate, answers: FormAnswers, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "resubmit");
  const documents = syncDocuments(template, answers, application.context, application.documents);
  if (documents.some((document) => document.status === "needs_revision" || document.status === "rejected")) {
    throw new Error("กรุณาแนบไฟล์ใหม่แทนเอกสารที่ขอให้แก้ไขก่อนส่ง");
  }
  return move({ ...application, answers, documents }, "under_review", actor, at, "resubmit");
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

export function reject(application: Application, actor: ApplicationActor, at: string, note: string): Application {
  assertCan(actor, application, "reject");
  if (!note.trim()) throw new Error("กรุณาระบุเหตุผล");
  return move(application, "rejected", actor, at, "reject", note.trim());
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
  });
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

// ─── รายงานผลการฝึกอบรม ─────────────────────────────────────────────────────────

export function submitCompletionReport(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "submit_report");
  return {
    ...application,
    completionReport: { submittedAt: at, submittedBy: actor.userName },
    updatedAt: at,
    history: [...application.history, audit(actor, at, "submit_report", note ? { note } : {})],
  };
}

export function endorseCompletionReport(application: Application, actor: ApplicationActor, at: string, note?: string): Application {
  assertCan(actor, application, "endorse_report");
  return {
    ...application,
    completionReport: { ...application.completionReport!, endorsedAt: at, endorsedBy: actor.userName },
    updatedAt: at,
    history: [...application.history, audit(actor, at, "endorse_report", note ? { note } : {})],
  };
}

export function certifyCompletion(application: Application, input: { announcementNo: string; announcementFile?: FileValue }, actor: ApplicationActor, at: string): Application {
  assertCan(actor, application, "certify_completion");
  const announcementNo = input.announcementNo.trim();
  if (!announcementNo) throw new Error("กรุณาระบุเลขที่ประกาศรับรองรายชื่อ");
  if (!input.announcementFile) throw new Error("กรุณาแนบไฟล์ประกาศรับรองรายชื่อ");
  if (!isPdf(input.announcementFile)) throw new Error("ไฟล์ประกาศรับรองรายชื่อต้องเป็น PDF");
  return move(application, "completed", actor, at, "certify_completion", `ประกาศ ${announcementNo}`, {
    completionReport: { ...application.completionReport!, announcementNo, announcementFile: input.announcementFile, certifiedAt: at, certifiedBy: actor.userName },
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
