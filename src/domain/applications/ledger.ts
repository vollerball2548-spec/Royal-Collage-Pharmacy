import { paymentPurposeLabel, type Application, type ApplicationKind, type PaymentPurpose } from "./model";
import { amountDue } from "./workflow";

/**
 * สมุดรายการชำระเงินของใบสมัคร (อ่านอย่างเดียว) — อ่านจาก application.payments ที่ Payment Adapter บันทึกไว้
 * ไม่มี payment store แยก
 */
export interface LedgerRow {
  key: string;
  applicationId: string;
  applicantId: string;
  applicantName: string;
  kind: ApplicationKind;
  offeringTitle: string;
  purpose: PaymentPurpose;
  purposeLabel: string;
  /** undefined = ยังไม่มีอัตราในประกาศ (เจ้าหน้าที่ต้องกำหนดก่อนเปิดชำระ) */
  amount?: number;
  status: "paid" | "pending" | "failed" | "due";
  reference?: string;
  processedAt?: string;
  adapter?: string;
}

export const ledgerStatusMeta: Readonly<Record<LedgerRow["status"], { label: string; variant: "success" | "info" | "danger" | "warning" }>> = {
  paid: { label: "ชำระแล้ว", variant: "success" },
  pending: { label: "รอผลการชำระ", variant: "info" },
  failed: { label: "ชำระไม่สำเร็จ", variant: "danger" },
  due: { label: "รอชำระ", variant: "warning" },
};

export function paymentLedger(applications: readonly Application[]): LedgerRow[] {
  return applications.flatMap((application) => {
    const base = {
      applicationId: application.id, applicantId: application.applicantId, applicantName: application.applicantName,
      kind: application.kind, offeringTitle: application.offeringTitle,
    };
    const rows: LedgerRow[] = application.payments.map((payment, index) => ({
      ...base, key: `${application.id}:${index}`, purpose: payment.purpose, purposeLabel: paymentPurposeLabel[payment.purpose],
      amount: payment.amount, status: payment.status, reference: payment.reference, processedAt: payment.processedAt, adapter: payment.adapter,
    }));
    const due = amountDue(application);
    if (due) rows.push({ ...base, key: `${application.id}:due`, purpose: due.purpose, purposeLabel: paymentPurposeLabel[due.purpose], amount: due.amount, status: "due" });
    return rows;
  }).sort((a, b) => (b.processedAt ?? "9999").localeCompare(a.processedAt ?? "9999"));
}

/** ยอดที่ชำระสำเร็จแยกตามประเภท */
export function ledgerPaidTotals(rows: readonly LedgerRow[]) {
  const totals: Partial<Record<PaymentPurpose, number>> = {};
  for (const row of rows) if (row.status === "paid" && row.amount !== undefined) totals[row.purpose] = (totals[row.purpose] ?? 0) + row.amount;
  return totals;
}
