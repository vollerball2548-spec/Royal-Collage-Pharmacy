import { describe, expect, it } from "vitest";

import {
  cancelRegistrationInvoice,
  createBangkokDueAt,
  createLockedRegistrationInvoice,
  getInvoiceBreakdown,
  payRegistrationInvoice,
  resolveInvoiceStatus,
  unlockRegistrationInvoice,
} from "./invoice";

const approvedAt = "2026-08-10T17:30:00.000Z";
const locked = createLockedRegistrationInvoice({
  registrationId: "REG-1",
  studentId: "STUDENT-1",
  courseCode: "TEST-101",
  courseTitle: "วิชาทดสอบ",
  credits: 3,
  at: approvedAt,
});
const paymentWindow = {
  opensAt: "2026-08-15T09:00:00+07:00",
  closesAt: "2026-08-31T16:30:00+07:00",
};

describe("registration invoice", () => {
  it("creates Bangkok end-of-day dueAt without an interval", () => {
    expect(createBangkokDueAt(approvedAt)).toBe("2026-08-25T23:59:59+07:00");
  });

  it("stays awaiting at the deadline and becomes overdue after it", () => {
    const invoice = unlockRegistrationInvoice(locked, approvedAt);

    expect(resolveInvoiceStatus(invoice, invoice.dueAt)).toBe("awaiting_payment");
    expect(resolveInvoiceStatus(invoice, "2026-08-25T17:00:00.001Z")).toBe("overdue");
  });

  it("applies one 500-baht late fee without compounding", () => {
    const invoice = unlockRegistrationInvoice(locked, approvedAt);
    const first = getInvoiceBreakdown(invoice, "2026-09-01T00:00:00.000Z");
    const second = getInvoiceBreakdown(invoice, "2026-10-01T00:00:00.000Z");

    expect(first).toEqual({ baseAmount: 3_000, lateFee: 500, total: 3_500 });
    expect(second).toEqual(first);
  });

  it("allows payment at both regular boundaries, charges during the 14-day grace period and then blocks payment", () => {
    const invoice = unlockRegistrationInvoice(locked, approvedAt, paymentWindow);
    expect(invoice.paymentWindow).toEqual({ ...paymentWindow, graceDays: 14, lateFee: 500 });
    expect(invoice.dueAt).toBe(paymentWindow.closesAt);

    const beforeOpening = "2026-08-15T08:59:59.999+07:00";
    expect(resolveInvoiceStatus(invoice, beforeOpening)).toBe("locked");
    expect(() => payRegistrationInvoice(invoice, beforeOpening)).toThrow("not payable while locked");
    expect(resolveInvoiceStatus(invoice, paymentWindow.opensAt)).toBe("awaiting_payment");
    expect(getInvoiceBreakdown(invoice, "2026-09-01T00:00:00+07:00").lateFee).toBe(500);
    expect(getInvoiceBreakdown(invoice, invoice.dueAt).lateFee).toBe(0);
    expect(resolveInvoiceStatus(invoice, "2026-09-15T00:00:00+07:00")).toBe("overdue");
    expect(payRegistrationInvoice(invoice, "2026-09-14T16:30:00+07:00").paidBreakdown?.lateFee).toBe(500);
    expect(() => payRegistrationInvoice(invoice, "2026-09-14T16:30:00.001+07:00")).toThrow();
  });

  it("honors a configured grace period and late fee including zero", () => {
    const invoice = unlockRegistrationInvoice(locked, approvedAt, {
      ...paymentWindow,
      graceDays: 0,
      lateFee: 0,
    });

    expect(invoice.dueAt).toBe(paymentWindow.closesAt);
    expect(resolveInvoiceStatus(invoice, paymentWindow.closesAt)).toBe("awaiting_payment");
    expect(resolveInvoiceStatus(invoice, "2026-08-31T16:30:00.001+07:00")).toBe("overdue");
    expect(getInvoiceBreakdown(invoice, "2026-08-31T16:30:00.001+07:00").lateFee).toBe(0);
    expect(unlockRegistrationInvoice(invoice, "2026-08-16T09:00:00+07:00").dueAt).toBe(invoice.dueAt);
  });

  it("rejects an invalid window rather than issuing an invoice with an invalid deadline", () => {
    expect(() => unlockRegistrationInvoice(locked, approvedAt, {
      ...paymentWindow,
      closesAt: approvedAt,
    })).toThrow("ช่วงชำระเงินไม่ถูกต้อง");
  });

  it("uses the submitted date to keep an on-time amount when confirmation arrives late", () => {
    const invoice = unlockRegistrationInvoice(locked, approvedAt, paymentWindow);
    const confirmedAt = "2026-09-17T09:00:00+07:00";
    const paid = payRegistrationInvoice(invoice, confirmedAt, { submittedAt: paymentWindow.closesAt });

    expect(paid.paidAt).toBe(confirmedAt);
    expect(paid.receiptNo).toBe("RC-2569-REG-1");
    expect(paid.paidBreakdown).toEqual({ baseAmount: 3_000, lateFee: 0, total: 3_000 });
    expect(getInvoiceBreakdown(paid, confirmedAt)).toEqual(paid.paidBreakdown);
  });

  it("retains the paid late fee and total across reloads, retries, and other lifecycle operations", () => {
    const invoice = unlockRegistrationInvoice(locked, approvedAt, paymentWindow);
    const paid = payRegistrationInvoice(invoice, "2026-09-13T00:00:00+07:00");
    const later = "2026-10-01T00:00:00+07:00";
    const restored: typeof paid = JSON.parse(JSON.stringify(paid));
    const returnedBreakdown = getInvoiceBreakdown(restored, later);
    returnedBreakdown.total = 0;

    expect(getInvoiceBreakdown(restored, later)).toEqual({ baseAmount: 3_000, lateFee: 500, total: 3_500 });
    expect(payRegistrationInvoice(restored, later)).toBe(restored);
    expect(unlockRegistrationInvoice(restored, later)).toBe(restored);
    expect(cancelRegistrationInvoice(restored, later)).toBe(restored);
  });

  it("preserves the historical base amount for legacy paid invoices with no saved breakdown", () => {
    const invoice = unlockRegistrationInvoice(locked, approvedAt);
    const paid = { ...invoice, status: "paid" as const, paidAt: "2026-09-15T00:00:00+07:00" };

    expect(getInvoiceBreakdown(paid, "2026-10-01T00:00:00+07:00"))
      .toEqual({ baseAmount: 3_000, lateFee: 0, total: 3_000 });
  });
});
