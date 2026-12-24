import type { SystemRole } from "@/roles/shared/features/roles/access-model";
import type { RoleAssignment } from "@/roles/shared/features/roles/role-assignment";
import type { FileValue, FormAnswers, FormContext } from "@/domain/forms/schema";
import type { CourseType } from "@/domain/training/plan";
import type { ProgramKind } from "@/domain/master-data/model";

/** เส้นทางการสมัคร 3 แบบที่แยกกันชัด */
export type ApplicationKind = "study" | "entrance_exam" | "approval_exam";

export const applicationKindLabel: Readonly<Record<ApplicationKind, string>> = {
  study: "สมัครเข้ารับการฝึกอบรม (CPE / Credit Bank)",
  entrance_exam: "สมัครสอบคัดเลือกเพื่อเข้ารับการฝึกอบรม",
  approval_exam: "สมัครสอบเพื่อขอหนังสืออนุมัติ",
};

/** ชื่อสถานะที่ใช้ในฝั่งผู้สมัคร โดยคงรหัสจัดเก็บเดิมเพื่อรองรับใบสมัครที่มีอยู่ */
export const REVISION_REQUIRED = "needs_revision" as const;

export const applicationStatuses = [
  "draft",
  "awaiting_payment",
  "payment_review",
  "under_review",
  REVISION_REQUIRED,
  "awaiting_president",
  "president_approved",
  "eligible",
  "rejected",
  "passed",
  "failed",
  "awaiting_tuition",
  "membership_pending",
  "enrolled",
  "completed",
  "approval_issued",
  "approval_denied",
  "cancelled",
] as const;
export type ApplicationStatus = (typeof applicationStatuses)[number];

export const applicationStatusMeta: Readonly<Record<ApplicationStatus, { label: string; variant: "neutral" | "info" | "warning" | "success" | "danger" }>> = {
  draft: { label: "ฉบับร่าง", variant: "neutral" },
  awaiting_payment: { label: "รอชำระเงิน", variant: "warning" },
  payment_review: { label: "รอระบบตรวจสอบการชำระเงิน (ไม่เกิน 7 วัน)", variant: "info" },
  under_review: { label: "รอตรวจสอบ (ไม่เกิน 7 วัน)", variant: "info" },
  needs_revision: { label: "รอแก้ไขเอกสาร", variant: "warning" },
  awaiting_president: { label: "รอประธานวิทยาลัยพิจารณา", variant: "info" },
  president_approved: { label: "ประธานวิทยาลัยอนุมัติแล้ว รอบันทึกผลอนุมัติ", variant: "info" },
  eligible: { label: "มีสิทธิ์สอบ (ประกาศรายชื่อแล้ว)", variant: "info" },
  rejected: { label: "ไม่ผ่านการตรวจคุณสมบัติ", variant: "danger" },
  passed: { label: "สอบผ่าน", variant: "success" },
  failed: { label: "สอบไม่ผ่าน (ปิดใบสมัคร)", variant: "danger" },
  awaiting_tuition: { label: "รอชำระค่าลงทะเบียน", variant: "warning" },
  membership_pending: { label: "รอขึ้นทะเบียนสมาชิกวิสามัญ", variant: "warning" },
  enrolled: { label: "เข้ารับการฝึกอบรม", variant: "success" },
  completed: { label: "สำเร็จการฝึกอบรม", variant: "success" },
  approval_issued: { label: "สภาฯ อนุมัติหนังสืออนุมัติแล้ว", variant: "success" },
  approval_denied: { label: "สภาฯ ไม่อนุมัติหนังสืออนุมัติ", variant: "danger" },
  cancelled: { label: "ยกเลิก", variant: "neutral" },
};

/** ชื่อสถานะในประวัติ — ประวัติรุ่นเก่ามีรหัสที่เลิกใช้แล้ว (president_review) จึงห้ามอ่าน meta ตรงๆ */
export function historyStatusLabel(status: string) {
  const current = status === "president_review" ? "awaiting_president" : status;
  return (applicationStatusMeta as Record<string, { label: string } | undefined>)[current]?.label ?? status;
}

/** สถานะที่ปิดใบสมัครแล้ว ไม่กันที่นั่ง */
export const closedStatuses: readonly ApplicationStatus[] = ["draft", "cancelled", "rejected", "failed"];

export type DocumentReviewStatus = "pending" | "approved" | "rejected" | "needs_revision";

export const documentReviewMeta: Readonly<Record<DocumentReviewStatus, { label: string; variant: "info" | "success" | "danger" | "warning" }>> = {
  pending: { label: "รอตรวจ", variant: "info" },
  approved: { label: "ผ่าน", variant: "success" },
  rejected: { label: "ไม่ผ่าน", variant: "danger" },
  needs_revision: { label: "ขอแก้ไข", variant: "warning" },
};

export interface ApplicationDocument {
  documentId: string;
  label: string;
  required: boolean;
  file?: FileValue;
  status: DocumentReviewStatus;
  note?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export type PaymentPurpose = "application_fee" | "tuition" | "membership" | "membership_upgrade";

export const paymentPurposeLabel: Readonly<Record<PaymentPurpose, string>> = {
  application_fee: "ค่าสมัคร",
  tuition: "ค่าลงทะเบียน",
  membership: "ค่าขึ้นทะเบียนสมาชิกวิสามัญ",
  membership_upgrade: "ค่าเลื่อนเป็นสมาชิกสามัญ",
};

export interface PaymentRecord {
  purpose: PaymentPurpose;
  amount: number;
  reference: string;
  chargeId: string;
  adapter: string;
  status: "paid" | "pending" | "failed";
  processedAt: string;
}

export interface ApplicationActor {
  userId: string;
  userName: string;
  role: SystemRole;
  organisationId: string;
  presidentTerm?: RoleAssignment;
}

export interface AuditEntry {
  at: string;
  actorId: string;
  actorName: string;
  actorRole: SystemRole;
  action: string;
  from?: ApplicationStatus;
  to?: ApplicationStatus;
  note?: string;
  /** ฟิลด์ที่เปลี่ยน (สำหรับการแก้ไขร่าง/คำตอบ) */
  changedFields?: string[];
}

export interface ExamResult {
  decision: "passed" | "failed";
  note?: string;
  recordedAt: string;
  recordedBy: string;
  /** ผลเดิมก่อนแก้ไข (ล่าสุดอยู่ท้าย) */
  revisions?: { decision: "passed" | "failed"; note?: string; recordedAt: string; recordedBy: string; reason: string }[];
}

export interface CouncilApproval {
  decision: "approved" | "not_approved";
  meetingNo: string;
  announcementNo: string;
  announcementFile?: FileValue;
  letterNo?: string;
  recordedAt: string;
  recordedBy: string;
}

/** สถานะใบอนุญาตตามทะเบียนสภาเภสัชกรรม — รอเชื่อม API จริง (mock คืน active เสมอ) */
export type LicenseStatus = "active" | "expired" | "suspended" | "revoked" | "unknown";

/** ผลตรวจโปรไฟล์จากทะเบียนสภาฯ แทนการให้ผู้สมัครแนบสำเนา/หลักฐานใบอนุญาต */
export interface CouncilProfileVerification {
  status: "verified" | "unverified";
  licenseStatus: LicenseStatus;
  /** วันหมดอายุใบอนุญาต (YYYY-MM-DD) — ยังไม่มีแหล่งข้อมูล จึงว่างใน mock */
  expiresAt?: string;
  suspended: boolean;
  checkedAt: string;
  /** ชื่อ adapter ที่ตรวจ เช่น "mock" */
  source: string;
}

export const licenseStatusLabel: Record<LicenseStatus, string> = {
  active: "ใช้งานได้",
  expired: "หมดอายุ",
  suspended: "ถูกพักใช้",
  revoked: "ถูกเพิกถอน",
  unknown: "ไม่ทราบสถานะ",
};

/** ใช้ตัดสินว่ายืนยันตัวตนผ่านหรือไม่ — กติกาเดียวทั้งหน้าสมัครและหลังบ้าน */
export function isLicenseUsable(verification: CouncilProfileVerification) {
  return verification.status === "verified" && verification.licenseStatus === "active" && !verification.suspended;
}

/** เกณฑ์สำเร็จหลักสูตรระยะสั้น (ร้อยละ) — Flowchart ข้อ 1.6 */
export const COMPLETION_SCORES = [
  { key: "practice", label: "ประเมินระหว่างฝึกและแฟ้มปฏิบัติงาน", min: 80 },
  { key: "written", label: "สอบข้อเขียน", min: 70 },
  { key: "practical", label: "สอบปฏิบัติ", min: 70 },
] as const;
export type CompletionScores = Record<(typeof COMPLETION_SCORES)[number]["key"], number>;

/**
 * การรายงานผลการฝึกอบรม: สถาบันส่ง → เจ้าหน้าที่วิทยาลัยเสนอประธาน → ประธานรับรอง → เจ้าหน้าที่วิทยาลัยส่งราชวิทยาลัย
 * → ที่ประชุมราชวิทยาลัย + ประกาศ (ใบสมัครเป็น completed)
 */
export interface CompletionReport {
  submittedAt: string;
  submittedBy: string;
  /** วันเริ่ม–สิ้นสุดการฝึกอบรมจริง (YYYY-MM-DD) */
  startDate?: string;
  endDate?: string;
  /** คะแนนของหลักสูตรระยะสั้น — หลักสูตรอื่นสถาบันยืนยันว่าครบเกณฑ์ */
  scores?: CompletionScores;
  proposedAt?: string;
  proposedBy?: string;
  endorsedAt?: string;
  endorsedBy?: string;
  forwardedAt?: string;
  forwardedBy?: string;
  /** ครั้งที่ประชุมราชวิทยาลัยที่พิจารณารายงานผล */
  meetingNo?: string;
  announcementNo?: string;
  announcementFile?: FileValue;
  certifiedAt?: string;
  certifiedBy?: string;
}

/** สรุปผลที่สถาบันรายงาน — ประธานและเจ้าหน้าที่ใช้ประกอบการรับรอง */
export function completionReportSummary(report: CompletionReport) {
  const date = (value: string) => new Date(value).toLocaleDateString("th-TH", { timeZone: "UTC" });
  return [
    report.startDate && report.endDate ? `ฝึกอบรม ${date(report.startDate)} – ${date(report.endDate)}` : null,
    ...(report.scores ? COMPLETION_SCORES.map(({ key, label }) => `${label} ร้อยละ ${report.scores![key]}`) : ["สถาบันยืนยันว่าครบตามเกณฑ์ของหลักสูตร"]),
  ].filter(Boolean).join(" · ");
}

/** รายงานผลรายวิชาประจำภาค: สถาบันส่ง → วิทยาลัยรับรอง (ลำดับในรายการ = ภาคที่) */
export interface TermReport {
  courses: { title: string; type: CourseType; grade: string }[];
  submittedAt: string;
  submittedBy: string;
  certifiedAt?: string;
  certifiedBy?: string;
}

export interface Application {
  id: string;
  kind: ApplicationKind;
  templateId: string;
  templateVersion: number;
  applicantId: string;
  applicantName: string;
  licenseNumber: string;
  offeringId: string;
  offeringTitle: string;
  collegeCode: string;
  institutionId?: string;
  institutionName?: string;
  roundId?: string;
  roundLabel?: string;
  /** บริบทที่ใช้ประเมินเงื่อนไขฟอร์ม (ประเภท, วิทยาลัย, Credit Bank ฯลฯ) */
  context: FormContext;
  answers: FormAnswers;
  documents: ApplicationDocument[];
  /** undefined = ยังไม่มีอัตราในแหล่งข้อมูล — เจ้าหน้าที่ต้องกำหนดก่อนเปิดชำระ */
  fees: { application?: number; tuition?: number };
  payments: PaymentRecord[];
  /** รายการชำระค่าสมัครที่เจ้าหน้าที่วิทยาลัยตรวจสอบแล้ว */
  applicationFeeVerification?: { reference: string; verifiedAt: string; verifiedBy: string };
  status: ApplicationStatus;
  institutionCode?: string;
  /** ผลตรวจทะเบียนสภาฯ ตอนกด "ยืนยันข้อมูล" (ใบสมัครรุ่นเก่าไม่มี) */
  councilVerification?: CouncilProfileVerification;
  /** Credit Bank: รายวิชาย่อยที่เลือก */
  subject?: { id: string; code: string; titleTh: string; credits?: number };
  /** ประกาศรายชื่อผู้มีสิทธิ์สอบและรายละเอียดการสอบ ที่แจ้งผู้สมัครเมื่อประกาศสิทธิ์สอบ */
  eligibilityAnnouncement?: { file: FileValue; examDetails: string };
  /** ผลคัดเลือกของสถาบัน: สัมภาษณ์ก่อนสอบกับวิทยาลัย */
  institutionResult?: { decision: "passed" | "failed"; at: string; by: string };
  examResult?: ExamResult;
  termReports?: TermReport[];
  /** ผลสอบประเมินรายชั้นปี (ล่าสุดต่อการสอบ) — key = PlanExam.id */
  assessments?: Record<string, { decision: "passed" | "failed"; at: string; by: string }>;
  /** สอบหนังสืออนุมัติ: วิทยาลัยรวบรวมรายงานผลสอบและเสนอที่ประชุมราชวิทยาลัยแล้ว */
  resultProposal?: { at: string; by: string };
  /** ใบสมัครรุ่นเก่าบันทึกเฉพาะเลขที่หนังสือ — ใบใหม่ใช้ councilApproval */
  approvalLetterNo?: string;
  /** ผลการพิจารณาของสภาเภสัชกรรม (แยกจากผลสอบ) */
  councilApproval?: CouncilApproval;
  /** หลังได้หนังสืออนุมัติ: คำขอเลื่อนเป็นสมาชิกสามัญ (ไม่เปลี่ยนสถานะสมาชิกอัตโนมัติ) */
  membershipUpgradeRequest?: { status: "awaiting_payment" | "paid" | "registered"; requestedAt: string };
  completionReport?: CompletionReport;
  /** ชำระแล้วรอตรวจสอบ: สถานะที่จะไปต่อเมื่อเจ้าหน้าที่ยืนยันการชำระ (ตัดสินตอนชำระ ตามสถานะสมาชิกขณะนั้น) */
  /** ขั้นถัดไปที่กำหนดตอนชำระ: ระยะสั้นใช้หลังบันทึกผลอนุมัติ (ใบเก่าใช้หลังยืนยันการชำระ) */
  paymentReview?: { next: "enrolled" | "membership_pending"; paidAt: string };
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  history: AuditEntry[];
}

/** ประเภทหลักสูตรของใบสมัคร (ชื่อที่แสดงอยู่ใน programKindMeta) */
export function programKindOf(application: Pick<Application, "kind" | "offeringId" | "context">): ProgramKind {
  if (application.kind === "approval_exam") return "approval_exam";
  if (application.kind === "study") return application.context?.creditBank === true ? "credit_bank" : "cpe";
  return application.offeringId.startsWith("advanced:") ? "higher_diploma" : "residency";
}
