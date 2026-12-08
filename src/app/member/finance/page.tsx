"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CENTRAL_PAYEE,
  createReceiptNumber,
  getInvoiceBreakdown,
  getInvoicePaymentWindow,
  invoiceKindLabel,
  resolveInvoiceKind,
  type InvoiceBreakdown,
  type RegistrationInvoice,
} from "@/roles/shared/features/finance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { ForbiddenState, LoadingState } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import PaymentDialog, { type PromptPaySubmission } from "@/roles/member/features/finance/components/PaymentDialog";
import { MockReceiptButton } from "@/roles/member/features/finance/components/MockReceiptButton";
import { useStudentPortal } from "@/roles/member/features/portal/use-student-portal";
import { formatPortalDateTime } from "@/roles/member/features/portal/ApprovalTimeline";
import {
  resolveStudentInvoiceDisplayStatus,
  type StudentInvoiceDisplayStatus,
} from "./payment-flow";

type PaymentWindow = ReturnType<typeof getInvoicePaymentWindow>;

type InvoiceView = RegistrationInvoice & {
  displayStatus: StudentInvoiceDisplayStatus;
  breakdown: InvoiceBreakdown;
  paymentWindowPhase: PaymentWindow["phase"];
  paymentWindowMessage?: string;
  canPay: boolean;
  paidAmount?: number;
  approvedPaymentReference?: string;
  evidenceFileName?: string;
  referenceNo?: string;
};

const statusMeta = {
  locked: { variant: "warning", label: "รออนุมัติก่อนชำระ" },
  awaiting_payment: { variant: "warning", label: "รอชำระเงิน" },
  overdue: { variant: "danger", label: "ค้างชำระ" },
  pending_review: { variant: "info", label: "รอตรวจสอบการชำระเงิน" },
  payment_rejected: { variant: "danger", label: "หลักฐานไม่ผ่านการตรวจสอบ" },
  paid: { variant: "success", label: "ชำระแล้ว" },
  cancelled: { variant: "neutral", label: "ยกเลิก" },
} as const;

function formatDueAt(invoice: RegistrationInvoice) {
  if (invoice.status === "locked") return "จะแสดงหลังคำขอได้รับอนุมัติ";
  if (!invoice.dueAt) return "—";
  return formatPortalDateTime(invoice.dueAt);
}

function formatPaymentWindowMessage({ phase, opensAt, closesAt, graceEndsAt }: PaymentWindow) {
  switch (phase) {
    case "before_open": return `เปิดรับชำระเงิน ${formatPortalDateTime(opensAt)}`;
    case "open": return `อยู่ในช่วงชำระปกติถึง ${formatPortalDateTime(closesAt)}`;
    case "grace": return `อยู่ในช่วงชำระล่าช้าถึง ${formatPortalDateTime(graceEndsAt)}`;
    case "closed": {
      const cutoff = graceEndsAt ?? closesAt;
      return cutoff ? `ปิดรับชำระเงินแล้ว (${formatPortalDateTime(cutoff)})` : "ปิดรับชำระเงินแล้ว";
    }
    case "unrestricted": return undefined;
  }
}

export default function FinancePage() {
  const portal = useStudentPortal();
  const { db, actor, invoices: studentInvoices, payments } = portal;
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const currentTime = Date.now();
    const now = new Date(nowMs);
    const nextChange = studentInvoices
      .filter((invoice) => invoice.status === "awaiting_payment")
      .flatMap((invoice) => {
        const { opensAt, closesAt, graceEndsAt } = getInvoicePaymentWindow(invoice, now);
        return [
          Date.parse(opensAt ?? ""),
          Date.parse(closesAt ?? invoice.dueAt ?? "") + 1,
          Date.parse(graceEndsAt ?? "") + 1,
        ];
      })
      .filter((boundary) => boundary > nowMs)
      .sort((left, right) => left - right)[0];
    if (nextChange === undefined) return;
    const delay = Math.max(0, Math.min(nextChange - currentTime, 2_147_483_647));
    const timeoutId = window.setTimeout(() => setNowMs(Date.now()), delay);
    return () => window.clearTimeout(timeoutId);
  }, [nowMs, studentInvoices]);

  const invoices = useMemo<InvoiceView[]>(() => {
    const now = new Date(nowMs);
    return [...studentInvoices]
      .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
      .map((invoice) => {
        const invoicePayments = payments
          .filter((payment) => payment.invoiceId === invoice.id)
          .sort((left, right) => Date.parse(right.submittedAt ?? "") - Date.parse(left.submittedAt ?? ""));
        const latestPayment = invoicePayments[0];
        const approvedPayment = invoicePayments.find((payment) => payment.status === "approved");
        const breakdown = getInvoiceBreakdown(invoice, latestPayment?.status === "pending" && latestPayment.submittedAt ? latestPayment.submittedAt : now);
        const paymentWindow = getInvoicePaymentWindow(invoice, now);
        const displayStatus = resolveStudentInvoiceDisplayStatus(
          invoice,
          latestPayment?.status === "pending" || latestPayment?.status === "rejected" ? latestPayment.status : null,
          now,
        );
        return {
          ...invoice,
          displayStatus,
          breakdown,
          paymentWindowPhase: paymentWindow.phase,
          paymentWindowMessage: invoice.status === "awaiting_payment" ? formatPaymentWindowMessage(paymentWindow) : undefined,
          canPay: paymentWindow.canPay && displayStatus !== "pending_review",
          paidAmount: invoice.status === "paid" ? invoice.paidBreakdown?.total ?? approvedPayment?.amount ?? breakdown.total : undefined,
          approvedPaymentReference: approvedPayment?.referenceNo,
          evidenceFileName: latestPayment?.evidenceFileName,
          referenceNo: latestPayment?.referenceNo,
        };
      });
  }, [nowMs, payments, studentInvoices]);

  const selectedInvoice = selectedInvoiceId ? invoices.find((invoice) => invoice.id === selectedInvoiceId) ?? null : null;

  if (!portal.isReady) {
    return <PageShell className="py-10"><LoadingState label="กำลังโหลดข้อมูลการเงิน" /></PageShell>;
  }
  if (!portal.isStudent || !actor) {
    return <PageShell className="py-10"><ForbiddenState description="หน้าการเงินแสดงเฉพาะรายการของผู้เรียนที่เข้าสู่ระบบ" /></PageShell>;
  }

  const totalFees = invoices.filter((invoice) => invoice.displayStatus !== "cancelled").reduce((total, invoice) => total + invoice.baseAmount, 0);
  const outstandingBalance = invoices
    .filter((invoice) => ["awaiting_payment", "overdue", "payment_rejected"].includes(invoice.displayStatus))
    .reduce((total, invoice) => total + invoice.breakdown.total, 0);
  const paidTotal = invoices.reduce((total, invoice) => total + (invoice.paidAmount ?? 0), 0);
  const hasLockedInvoice = invoices.some((invoice) => invoice.status === "locked");

  const handleSubmitted = (invoiceId: string, submission: PromptPaySubmission) => {
    if (!selectedInvoice?.canPay) return false;
    const now = new Date();
    if (
      !getInvoicePaymentWindow(selectedInvoice, now).canPay
      || getInvoiceBreakdown(selectedInvoice, now).total !== selectedInvoice.breakdown.total
    ) {
      setNowMs(now.getTime());
      return false;
    }
    try {
      db.submitStudentPayment(actor, { invoiceId, ...submission });
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "รายการนี้ยังไม่พร้อมชำระเงิน");
      return false;
    }
  };

  return (
    <>
      <PageShell className="space-y-5">
        {hasLockedInvoice ? (
          <div role="note" className="flex items-start gap-3 rounded-xl border border-warning-border bg-warning-soft p-4 text-warning-on-soft">
            <span aria-hidden="true" className="material-symbols-outlined">hourglass_top</span>
            <div>
              <p className="text-sm font-semibold">มีรายการที่รออนุมัติก่อนชำระเงิน</p>
              <p className="mt-1 text-xs">เมื่อสถาบันหลักอนุมัติคำขอลงทะเบียน คุณจะชำระเงินและดูวันครบกำหนดได้</p>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card><CardContent className="flex items-center gap-4 p-5">
            <span aria-hidden="true" className="material-symbols-outlined flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-xl text-primary">account_balance_wallet</span>
            <div><h2 className="mb-0.5 text-xs font-medium text-muted-foreground">ค่าธรรมเนียมรวม (ไม่รวมค่าปรับ)</h2><div className="text-2xl font-bold tabular-nums">฿{totalFees.toLocaleString()}</div></div>
          </CardContent></Card>
          <Card className="border-danger-border"><CardContent className="flex items-center gap-4 p-5">
            <span aria-hidden="true" className="material-symbols-outlined flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-xl text-destructive">warning</span>
            <div><h2 className="mb-0.5 text-xs font-medium text-muted-foreground">ยอดรอชำระ/ค้างชำระ</h2><div className="text-2xl font-bold tabular-nums text-destructive">฿{outstandingBalance.toLocaleString()}</div></div>
          </CardContent></Card>
          <Card><CardContent className="flex items-center gap-4 p-5">
            <span aria-hidden="true" className="material-symbols-outlined flex h-10 w-10 items-center justify-center rounded-full bg-success-soft text-xl text-success-on-soft">receipt_long</span>
            <div><h2 className="mb-0.5 text-xs font-medium text-muted-foreground">ยอดที่ชำระแล้ว</h2><div className="text-2xl font-bold tabular-nums">฿{paidTotal.toLocaleString()}</div></div>
          </CardContent></Card>
        </div>

        <Card>
          <CardHeader className="px-5 pb-0 pt-4"><CardTitle className="text-sm">รายการชำระเงินและใบเสร็จ</CardTitle></CardHeader>
          <CardContent className="mt-3 p-0">
            <div className="overflow-x-auto">
              <Table className="min-w-[860px]">
                <TableHeader><TableRow>
                  <TableHead className="h-9 text-xs">รายการ</TableHead>
                  <TableHead className="h-9 text-xs">ประเภท</TableHead>
                  <TableHead className="h-9 text-xs">ผู้รับชำระ</TableHead>
                  <TableHead className="h-9 text-xs">ยอดชำระ</TableHead>
                   <TableHead className="h-9 text-xs">ช่วงชำระ / วันที่ชำระแล้ว</TableHead>
                  <TableHead className="h-9 text-xs">สถานะ</TableHead>
                  <TableHead className="h-9 text-xs">หลักฐาน / ใบเสร็จ</TableHead>
                  <TableHead className="h-9 text-xs">การดำเนินการ</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {invoices.map((invoice) => {
                     const status = invoice.status === "awaiting_payment" && invoice.paymentWindowPhase === "before_open"
                       ? { variant: "warning", label: "ยังไม่เปิดรับชำระ" } as const
                       : statusMeta[invoice.displayStatus];
                    return (
                      <TableRow key={invoice.id}>
                        <TableCell className="max-w-64 whitespace-normal py-3 text-xs"><span className="block font-medium">{invoice.description}</span><span className="mt-0.5 block font-mono text-2xs text-muted-foreground">{invoice.id}</span></TableCell>
                        <TableCell className="py-3 text-xs">{invoiceKindLabel[resolveInvoiceKind(invoice)]}</TableCell>
                        <TableCell className="max-w-48 whitespace-normal py-3 text-xs">{invoice.payee?.label ?? CENTRAL_PAYEE.label}</TableCell>
                        <TableCell className="py-3 text-xs font-medium tabular-nums">
                          ฿{(invoice.paidAmount ?? invoice.breakdown.total).toLocaleString()}
                          {invoice.breakdown.lateFee > 0 ? <p className="mt-1 text-xs text-danger">รวมค่าปรับ ฿{invoice.breakdown.lateFee.toLocaleString()}</p> : null}
                        </TableCell>
                         <TableCell className="max-w-56 whitespace-normal py-3 text-xs">
                           {invoice.status === "paid" ? `ชำระ ${formatPortalDateTime(invoice.paidAt)}` : (
                             invoice.paymentWindowMessage ?? formatDueAt(invoice)
                           )}
                         </TableCell>
                        <TableCell className="py-3 text-xs"><Badge variant={status.variant}>{status.label}</Badge></TableCell>
                        <TableCell className="max-w-48 whitespace-normal py-3 text-xs">
                          {invoice.receiptNo ? <span className="block font-mono">ใบเสร็จ {invoice.receiptNo}</span> : null}
                          {invoice.evidenceFileName ? <span className="block text-muted-foreground">{invoice.evidenceFileName}{invoice.referenceNo ? ` · เลขอ้างอิง ${invoice.referenceNo}` : ""}</span> : null}
                          {!invoice.receiptNo && !invoice.evidenceFileName ? <span className="text-muted-foreground">—</span> : null}
                        </TableCell>
                        <TableCell className="py-3 text-xs">
                           {invoice.status === "awaiting_payment" && invoice.displayStatus !== "pending_review" ? (
                             <Button size="sm" className="min-h-11 text-xs" disabled={!invoice.canPay} onClick={() => setSelectedInvoiceId(invoice.id)}>
                               {invoice.displayStatus === "payment_rejected" ? "ส่งหลักฐานใหม่" : "ชำระเงิน"}
                             </Button>
                           ) : null}
                          {invoice.displayStatus === "pending_review" ? <span className="text-muted-foreground">กำลังตรวจสอบ</span> : null}
                          {invoice.displayStatus === "paid" ? (
                            <MockReceiptButton receipt={{
                              number: invoice.receiptNo ?? createReceiptNumber(invoice.id, invoice.paidAt ?? invoice.createdAt),
                              documentReference: invoice.id,
                              paymentReference: invoice.approvedPaymentReference,
                              payer: actor.displayName,
                               payee: invoice.payee?.label ?? CENTRAL_PAYEE.label,
                               description: invoice.description,
                               baseAmount: invoice.breakdown.baseAmount,
                               lateFee: invoice.breakdown.lateFee,
                               amount: invoice.paidAmount,
                              paidAt: invoice.paidAt,
                            }} />
                          ) : null}
                           {invoice.status === "locked" ? <span className="text-muted-foreground">ยังชำระไม่ได้</span> : null}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {invoices.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="h-28 text-center text-content-muted">ยังไม่มีใบแจ้งชำระเงิน</TableCell></TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        <p className="text-xs text-muted-foreground">สถานะ “ชำระแล้ว” และเลขที่ใบเสร็จจะแสดงหลังเจ้าหน้าที่การเงินยืนยันรับชำระจากหลักฐานเท่านั้น</p>
      </PageShell>
      {selectedInvoice ? (
        <PaymentDialog
          successDescription="ส่งหลักฐานแล้ว สถานะเป็น “รอตรวจสอบการชำระเงิน” จนกว่าเจ้าหน้าที่การเงินจะยืนยันรับชำระ"
          item={{
            id: selectedInvoice.id,
            description: selectedInvoice.description,
            amount: selectedInvoice.breakdown.total,
            baseAmount: selectedInvoice.breakdown.baseAmount,
            lateFee: selectedInvoice.breakdown.lateFee,
            paymentWindowMessage: selectedInvoice.paymentWindowMessage,
            canPay: selectedInvoice.canPay,
          }}
          onSubmitted={handleSubmitted}
          onOpenChange={(open) => { if (!open) setSelectedInvoiceId(null); }}
        />
      ) : null}
    </>
  );
}
