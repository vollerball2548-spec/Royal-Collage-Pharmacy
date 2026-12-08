export type PaymentMethod = "promptpay" | "credit_card" | "debit_card";
export type InvoiceLifecycleStatus = "locked" | "awaiting_payment" | "paid" | "cancelled";
export type InvoiceDisplayStatus = InvoiceLifecycleStatus | "overdue";

/**
 * ประเภทรายการชำระเงิน แยกตามแหล่งที่มาของยอด
 * - registration: ค่าลงทะเบียนเรียนรายเทอม (หลักสูตร 1 ปี / 4 ปี)
 * - short_course: ค่าหลักสูตร Short Course
 * - membership: ค่าขึ้นทะเบียนสมาชิก
 * - exam_retake: ค่าสอบซ่อม (ครั้งที่ 2 เป็นต้นไป)
 * - request_fee: ค่าใช้จ่ายอื่นตามประเภทคำร้อง
 */
export const invoiceKinds = ["registration", "short_course", "membership", "exam_retake", "request_fee"] as const;
export type InvoiceKind = (typeof invoiceKinds)[number];

export const invoiceKindLabel: Readonly<Record<InvoiceKind, string>> = {
  registration: "ค่าลงทะเบียนเรียน",
  short_course: "ค่าหลักสูตรระยะสั้น",
  membership: "ค่าขึ้นทะเบียนสมาชิก",
  exam_retake: "ค่าสอบซ่อม",
  request_fee: "ค่าธรรมเนียมคำร้อง",
};

export function isInvoiceKind(value: unknown): value is InvoiceKind {
  return typeof value === "string" && (invoiceKinds as readonly string[]).includes(value);
}

/** ผู้รับชำระ อ้างอิงหน่วยงานที่ตั้งไว้ในระบบ (ไม่เก็บเลขบัญชีในฝั่ง Client) */
export interface InvoicePayee {
  organisationId: string;
  label: string;
}

export const CENTRAL_PAYEE: InvoicePayee = {
  organisationId: "org-royal-college",
  label: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย (ชำระเงินส่วนกลาง)",
};

export interface InvoicePaymentWindow {
  readonly opensAt: string;
  readonly closesAt: string;
  readonly graceDays?: number;
  readonly lateFee?: number;
}

export interface InvoiceBreakdown {
  baseAmount: number;
  lateFee: number;
  total: number;
}

export interface RegistrationInvoice {
  id: string;
  registrationId: string;
  term?: string;
  registrationIds?: readonly string[];
  studentId: string;
  description: string;
  baseAmount: number;
  status: InvoiceLifecycleStatus;
  createdAt: string;
  updatedAt: string;
  /** เวลาปิดรอบปกติ ก่อนเริ่มคิดค่าปรับในช่วงผ่อนผัน */
  dueAt?: string;
  paymentWindow?: InvoicePaymentWindow;
  paidAt?: string;
  /** ยอด ณ เวลาชำระที่บันทึกเมื่อยืนยันรับชำระ */
  readonly paidBreakdown?: Readonly<InvoiceBreakdown>;
  cancelledAt?: string;
  /** ไม่ระบุ = registration (ข้อมูลเดิมก่อนแยกประเภท) */
  kind?: InvoiceKind;
  payee?: InvoicePayee;
  /** ออกโดยระบบเมื่อยืนยันรับชำระเท่านั้น */
  receiptNo?: string;
}

export function resolveInvoiceKind(invoice: Pick<RegistrationInvoice, "kind">): InvoiceKind {
  return invoice.kind ?? "registration";
}

export function createReceiptNumber(invoiceId: string, paidAt: string) {
  const parsed = new Date(paidAt);
  const year = Number.isNaN(parsed.getTime()) ? "0000" : String(parsed.getUTCFullYear() + 543);
  return `RC-${year}-${invoiceId.replace(/^INV-/, "")}`;
}
export const invoicePolicy = {
  paymentWindowDays: 14,
  graceDays: 14,
  lateFee: 500,
  timeZone: "Asia/Bangkok",
} as const;

const bangkokDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: invoicePolicy.timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function bangkokCalendarParts(iso: string) {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) throw new Error(`Invalid ISO instant: ${iso}`);

  const parts = bangkokDateFormatter.formatToParts(instant);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  return { year: value("year"), month: value("month"), day: value("day") };
}

export function createBangkokDueAt(
  startsAt: string,
  paymentWindowDays: number = invoicePolicy.paymentWindowDays,
): string {
  const { year, month, day } = bangkokCalendarParts(startsAt);
  const dueDate = new Date(Date.UTC(year, month - 1, day + paymentWindowDays));
  const yyyy = String(dueDate.getUTCFullYear()).padStart(4, "0");
  const mm = String(dueDate.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dueDate.getUTCDate()).padStart(2, "0");

  return `${yyyy}-${mm}-${dd}T23:59:59+07:00`;
}

export function createLockedRegistrationInvoice(input: {
  registrationId: string;
  studentId: string;
  courseCode: string;
  courseTitle: string;
  credits: number;
  at: string;
}): RegistrationInvoice {
  return {
    id: `INV-${input.registrationId}`,
    registrationId: input.registrationId,
    studentId: input.studentId,
    description: `ค่าลงทะเบียน ${input.courseCode} ${input.courseTitle}`,
    baseAmount: input.credits * 1_000,
    status: "locked",
    createdAt: input.at,
    updatedAt: input.at,
    kind: "registration",
    payee: CENTRAL_PAYEE,
  };
}

export function unlockRegistrationInvoice(
  invoice: RegistrationInvoice,
  approvedAt = new Date().toISOString(),
  paymentWindow?: InvoicePaymentWindow,
): RegistrationInvoice {
  if (invoice.status === "paid") return invoice;

  const window = paymentWindow ?? invoice.paymentWindow;
  const graceDays = window?.graceDays ?? invoicePolicy.graceDays;
  const lateFee = window?.lateFee ?? invoicePolicy.lateFee;
  let dueAt: string;
  if (window) {
    const opensAt = Date.parse(window.opensAt);
    const closesAt = Date.parse(window.closesAt);
    if (!Number.isFinite(opensAt) || !Number.isFinite(closesAt) || opensAt > closesAt) {
      throw new Error("ช่วงชำระเงินไม่ถูกต้อง");
    }
    if (!Number.isSafeInteger(graceDays) || graceDays < 0 || !Number.isFinite(lateFee) || lateFee < 0) {
      throw new Error("ระยะผ่อนผันหรือค่าปรับไม่ถูกต้อง");
    }
    dueAt = window.closesAt;
  } else {
    dueAt = createBangkokDueAt(approvedAt);
  }

  return {
    ...invoice,
    status: "awaiting_payment",
    dueAt,
    ...(window && { paymentWindow: { ...window, graceDays, lateFee } }),
    updatedAt: approvedAt,
    cancelledAt: undefined,
  };
}

export function cancelRegistrationInvoice(
  invoice: RegistrationInvoice,
  at = new Date().toISOString(),
): RegistrationInvoice {
  if (invoice.status === "paid") return invoice;
  return { ...invoice, status: "cancelled", cancelledAt: at, updatedAt: at };
}

export function payRegistrationInvoice(
  invoice: RegistrationInvoice,
  at = new Date().toISOString(),
  options?: { submittedAt?: string },
): RegistrationInvoice {
  if (invoice.status === "paid") return invoice;
  const submittedAt = options?.submittedAt ?? at;
  const status = resolveInvoiceStatus(invoice, submittedAt);
  if (status === "locked" || status === "cancelled" || !getInvoicePaymentWindow(invoice, submittedAt).canPay) {
    throw new Error(`Invoice ${invoice.id} is not payable while ${status}`);
  }

  return {
    ...invoice,
    status: "paid",
    paidAt: at,
    paidBreakdown: Object.freeze(getInvoiceBreakdown(invoice, submittedAt)),
    updatedAt: at,
    receiptNo: invoice.receiptNo ?? createReceiptNumber(invoice.id, at),
  };
}

export function resolveInvoiceStatus(
  invoice: RegistrationInvoice,
  now: Date | string = new Date(),
): InvoiceDisplayStatus {
  if (invoice.status !== "awaiting_payment") return invoice.status;
  const nowMs = typeof now === "string" ? new Date(now).getTime() : now.getTime();
  if (invoice.paymentWindow) {
    const { phase } = getInvoicePaymentWindow(invoice, now);
    if (phase === "before_open") return "locked";
    if (phase === "grace" || phase === "closed") return "overdue";
  } else if (invoice.dueAt && nowMs > Date.parse(invoice.dueAt)) return "overdue";
  return invoice.status;
}

export function getInvoicePaymentWindow(invoice: RegistrationInvoice, now: Date | string = new Date()): {
  phase: "before_open" | "open" | "grace" | "closed" | "unrestricted";
  canPay: boolean;
  opensAt?: string;
  closesAt?: string;
  graceEndsAt?: string;
} {
  if (!invoice.paymentWindow) return { phase: "unrestricted", canPay: invoice.status === "awaiting_payment" };
  const { opensAt, closesAt, graceDays = invoicePolicy.graceDays } = invoice.paymentWindow;
  const start = Date.parse(opensAt);
  const close = Date.parse(closesAt);
  const end = close + graceDays * 86_400_000;
  const timestamp = typeof now === "string" ? Date.parse(now) : now.getTime();
  if (![start, close, end, timestamp].every(Number.isFinite) || start > close || close > end || Math.abs(end) > 8.64e15) {
    return { phase: "closed", canPay: false };
  }
  const phase = timestamp < start ? "before_open" : timestamp <= close ? "open" : timestamp <= end ? "grace" : "closed";
  return { phase, canPay: invoice.status === "awaiting_payment" && (phase === "open" || phase === "grace"),
    opensAt, closesAt, graceEndsAt: new Date(end).toISOString() };
}

/** รอบเฉพาะรายการเมื่อไม่ได้ตั้งรอบรวม เช่น ค่าหลักสูตรระยะสั้นหลังอนุมัติ */
export function defaultInvoicePaymentWindow(at: string): InvoicePaymentWindow {
  return { opensAt: at, closesAt: createBangkokDueAt(at), graceDays: invoicePolicy.graceDays, lateFee: invoicePolicy.lateFee };
}

export function getInvoiceBreakdown(
  invoice: RegistrationInvoice,
  now: Date | string = new Date(),
): InvoiceBreakdown {
  if (invoice.status === "paid" && invoice.paidBreakdown) return { ...invoice.paidBreakdown };

  const status = resolveInvoiceStatus(invoice, now);
  const lateFee = status === "overdue" ? (invoice.paymentWindow?.lateFee ?? invoicePolicy.lateFee) : 0;
  return {
    baseAmount: invoice.baseAmount,
    lateFee,
    total: invoice.baseAmount + lateFee,
  };
}
