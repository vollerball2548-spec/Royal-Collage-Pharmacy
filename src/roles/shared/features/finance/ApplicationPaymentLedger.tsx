"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { applicationKindLabel, paymentPurposeLabel, type PaymentPurpose } from "@/domain/applications/model";
import { ledgerPaidTotals, ledgerStatusMeta, type LedgerRow } from "@/domain/applications/ledger";

const baht = (amount?: number) => (amount === undefined ? "รอกำหนดอัตรา" : `${amount.toLocaleString("th-TH")} บาท`);
const when = (iso?: string) => (iso ? new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "—");

/** ตารางรายการชำระเงินของใบสมัคร (อ่านอย่างเดียว) — ข้อมูลมาจาก application.payments ที่ Payment Adapter บันทึก */
export function ApplicationPaymentLedger({
  rows,
  showApplicant = false,
  renderReceipt,
}: {
  rows: readonly LedgerRow[];
  showApplicant?: boolean;
  renderReceipt?: (row: LedgerRow) => ReactNode;
}) {
  const totals = ledgerPaidTotals(rows);
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">ยังไม่มีรายการชำระเงินจากใบสมัคร</p>;
  return (
    <div className="space-y-4">
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(paymentPurposeLabel) as PaymentPurpose[]).map((purpose) => (
          <div key={purpose} className="rounded-xl border border-border p-3">
            <dt className="text-xs text-muted-foreground">{paymentPurposeLabel[purpose]} (ชำระแล้ว)</dt>
            <dd className="text-lg font-semibold">{(totals[purpose] ?? 0).toLocaleString("th-TH")} บาท</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[40rem] text-sm">
          <caption className="sr-only">รายการชำระเงินของใบสมัคร</caption>
          <thead className="bg-surface-container-low text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="p-3">ใบสมัคร</th>
              {showApplicant ? <th scope="col" className="p-3">ผู้สมัคร</th> : null}
              <th scope="col" className="p-3">รายการ</th>
              <th scope="col" className="p-3 text-right">จำนวนเงิน</th>
              <th scope="col" className="p-3">สถานะ</th>
              <th scope="col" className="p-3">เลขอ้างอิง / เวลา</th>
              {renderReceipt ? <th scope="col" className="p-3">ใบเสร็จ</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.key}>
                <td className="p-3"><span className="block font-mono text-xs text-primary">{row.applicationId}</span><span className="text-xs text-muted-foreground">{applicationKindLabel[row.kind]} · {row.offeringTitle}</span></td>
                {showApplicant ? <td className="p-3">{row.applicantName}</td> : null}
                <td className="p-3">{row.purposeLabel}</td>
                <td className="p-3 text-right tabular-nums">{baht(row.amount)}</td>
                <td className="p-3"><Badge variant={ledgerStatusMeta[row.status].variant}>{ledgerStatusMeta[row.status].label}</Badge></td>
                <td className="p-3 text-xs text-muted-foreground"><span className="block font-mono">{row.reference ?? "—"}</span>{when(row.processedAt)}</td>
                {renderReceipt ? <td className="p-3">{row.status === "paid" ? renderReceipt(row) : "—"}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">รายการนี้เป็นการทดสอบ ไม่มีการตัดเงินจริง</p>
    </div>
  );
}
