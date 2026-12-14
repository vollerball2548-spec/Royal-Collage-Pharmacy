import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import FinancePage from "./page";
import { downloadMockReceiptPdf } from "@/roles/member/features/finance/lib/mock-receipt-pdf";
import { createLockedRegistrationInvoice, getInvoicePaymentWindow, unlockRegistrationInvoice, type RegistrationInvoice } from "@/roles/shared/features/finance";

const portal = vi.hoisted(() => ({
  isReady: true,
  isStudent: true,
  studentId: "student-test",
  actor: { userId: "student-test", displayName: "ผู้เรียน", role: "student", organisationId: "org-inst-siriraj" },
  invoices: [
    {
      id: "INV-LOCKED", registrationId: "REG-LOCKED", studentId: "student-test",
      description: "ค่าลงทะเบียนรอการอนุมัติ", baseAmount: 5_000, status: "locked", kind: "registration",
      createdAt: "2026-09-01T00:00:00Z", updatedAt: "2026-09-01T00:00:00Z",
    },
    {
      id: "INV-OPEN", registrationId: "REG-OPEN", studentId: "student-test",
      description: "ค่าลงทะเบียนที่อนุมัติแล้ว", baseAmount: 3_000, status: "awaiting_payment", kind: "registration",
      createdAt: "2026-09-02T00:00:00Z", updatedAt: "2026-09-02T00:00:00Z", dueAt: "2099-01-01T23:59:59+07:00",
    },
    {
      id: "INV-PAID", registrationId: "SC-1", studentId: "student-test",
      description: "หลักสูตรดูแลผู้ป่วยโรคเรื้อรัง", baseAmount: 4_000, status: "paid", kind: "short_course",
      payee: { organisationId: "org-inst-siriraj", label: "สถาบันฝึกอบรมโรงพยาบาลศิริราช" },
      paidAt: "2026-09-03T00:00:00Z", receiptNo: "RC-2569-SC-1",
      createdAt: "2026-09-03T00:00:00Z", updatedAt: "2026-09-03T00:00:00Z",
    },
    {
      id: "INV-REVIEW", registrationId: "REG-REVIEW", studentId: "student-test",
      description: "ค่าลงทะเบียนรอตรวจสอบ", baseAmount: 2_000, status: "awaiting_payment",
      createdAt: "2026-09-04T00:00:00Z", updatedAt: "2026-09-04T00:00:00Z",
    },
    {
      id: "INV-LEGACY", registrationId: "REG-LEGACY", studentId: "student-test",
      description: "ค่าลงทะเบียนย้อนหลัง", baseAmount: 1_000, status: "paid",
      createdAt: "2026-09-05T00:00:00Z", updatedAt: "2026-09-05T00:00:00Z",
    },
    {
      id: "INV-PAID-LATE", registrationId: "REG-PAID-LATE", studentId: "student-test",
      description: "ค่าลงทะเบียนที่ชำระล่าช้า", baseAmount: 3_000, status: "paid", kind: "registration",
      paidAt: "2026-09-06T00:00:00Z",
      paidBreakdown: { baseAmount: 3_000, lateFee: 250, total: 3_250 },
      createdAt: "2026-09-05T00:00:00Z", updatedAt: "2026-09-06T00:00:00Z",
    },
  ] as RegistrationInvoice[],
  payments: [
    { invoiceId: "INV-PAID", amount: 4_500, status: "approved", referenceNo: "CONFIRMED-REF", submittedAt: "2026-09-03T00:00:00Z" },
    { invoiceId: "INV-PAID", amount: 4_000, status: "rejected", referenceNo: "REJECTED-REF", submittedAt: "2026-09-04T00:00:00Z" },
    { invoiceId: "INV-REVIEW", amount: 2_000, status: "pending", referenceNo: "REVIEW-REF", submittedAt: "2026-09-04T00:00:00Z" },
  ],
  db: { submitStudentPayment: vi.fn() },
}));
vi.mock("@/roles/member/features/portal/use-student-portal", () => ({ useStudentPortal: () => portal }));
vi.mock("@/roles/member/features/finance/lib/mock-receipt-pdf", () => ({ downloadMockReceiptPdf: vi.fn() }));

const originalInvoices = portal.invoices;
afterEach(() => {
  cleanup();
  portal.invoices = originalInvoices;
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

function row(text: string) {
  return within(screen.getByText(text).closest("tr")!);
}

describe("student finance", () => {
  it("separates payment types, payees and receipts, and blocks payment before approval", () => {
    render(<FinancePage />);
    expect(row("ค่าลงทะเบียนรอการอนุมัติ").getByText("ยังชำระไม่ได้")).toBeTruthy();
    expect(row("ค่าลงทะเบียนรอการอนุมัติ").queryByRole("button", { name: "ชำระเงิน" })).toBeNull();
    expect(row("หลักสูตรดูแลผู้ป่วยโรคเรื้อรัง").getByText("ค่าหลักสูตรระยะสั้น", { selector: "td" })).toBeTruthy();
    expect(row("หลักสูตรดูแลผู้ป่วยโรคเรื้อรัง").getByText("สถาบันฝึกอบรมโรงพยาบาลศิริราช")).toBeTruthy();
    expect(row("หลักสูตรดูแลผู้ป่วยโรคเรื้อรัง").getByText("ใบเสร็จ RC-2569-SC-1")).toBeTruthy();
  });

  it("sends evidence through the guarded store action instead of marking the invoice paid", async () => {
    render(<FinancePage />);
    fireEvent.click(row("ค่าลงทะเบียนที่อนุมัติแล้ว").getByRole("button", { name: "ชำระเงิน" }));
    fireEvent.change(screen.getByLabelText("เลขอ้างอิงการชำระเงิน"), { target: { value: "REF-1" } });
    fireEvent.change(screen.getByLabelText(/หลักฐานการชำระเงิน/, { selector: "input" }), {
      target: { files: [new File(["proof"], "proof.png", { type: "image/png" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: "ส่งหลักฐานการชำระเงิน" }));
    await waitFor(() => expect(portal.db.submitStudentPayment).toHaveBeenCalledTimes(1));
    expect(portal.db.submitStudentPayment.mock.calls[0]).toEqual([
      portal.actor,
      expect.objectContaining({ invoiceId: "INV-OPEN", referenceNo: "REF-1", evidenceFileName: "proof.png" }),
    ]);
    await waitFor(() => expect(screen.getByRole("heading", { name: "ส่งหลักฐานการชำระเงินแล้ว" })).toBeTruthy());
  });

  it("updates payment availability and the quoted late fee at the configured boundaries", () => {
    const opensAt = "2026-09-10T09:59:59+07:00";
    const closesAt = "2026-09-10T10:00:00+07:00";
    const createdAt = "2026-09-01T10:00:00+07:00";
    const invoice = unlockRegistrationInvoice(createLockedRegistrationInvoice({
      registrationId: "REG-WINDOW",
      studentId: "student-test",
      courseCode: "TEST-101",
      courseTitle: "ทดสอบช่วงรับชำระ",
      credits: 3,
      at: createdAt,
    }), createdAt, { opensAt, closesAt, graceDays: 14, lateFee: 500 });
    portal.invoices = [...originalInvoices, invoice];
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse(opensAt) - 1);
    render(<FinancePage />);

    const paymentRow = () => row(invoice.description);
    const payButton = () => paymentRow().getByRole<HTMLButtonElement>("button", { name: "ชำระเงิน" });
    expect(paymentRow().getByText("ยังไม่เปิดรับชำระ")).toBeTruthy();
    expect(payButton().disabled).toBe(true);

    act(() => vi.advanceTimersByTime(1));
    expect(paymentRow().getByText(/อยู่ในช่วงชำระปกติถึง/)).toBeTruthy();
    expect(payButton().disabled).toBe(false);
    fireEvent.click(payButton());
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByRole("status").textContent).toMatch(/อยู่ในช่วงชำระปกติถึง/);
    expect(dialog.queryByText("ค่าปรับชำระล่าช้า")).toBeNull();

    act(() => vi.advanceTimersByTime(Date.parse(closesAt) - Date.parse(opensAt) + 1));
    expect(paymentRow().getByText(/อยู่ในช่วงชำระล่าช้าถึง/)).toBeTruthy();
    expect(dialog.getByText("ค่าปรับชำระล่าช้า").nextElementSibling?.textContent).toBe("฿500");
    expect(dialog.getByText("ยอดชำระรวม").nextElementSibling?.textContent).toBe("฿3,500");
    const submit = dialog.getByRole<HTMLButtonElement>("button", { name: "ส่งหลักฐานการชำระเงิน" });
    expect(submit.disabled).toBe(false);

    const { graceEndsAt } = getInvoicePaymentWindow(invoice, new Date());
    act(() => vi.advanceTimersByTime(Date.parse(graceEndsAt!) - Date.now() + 1));
    expect(paymentRow().getByText(/ปิดรับชำระเงินแล้ว/)).toBeTruthy();
    expect(dialog.getByRole("status").textContent).toMatch(/ปิดรับชำระเงินแล้ว/);
    expect(submit.disabled).toBe(true);
    fireEvent.submit(submit.form!);
    expect(portal.db.submitStudentPayment).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole("button", { name: "ปิดหน้าต่าง" }));
    expect(payButton().disabled).toBe(true);
  });

  it("prints and downloads a mock receipt using the confirmed payment details only", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    render(<FinancePage />);
    const receiptButton = { name: "ดาวน์โหลดใบเสร็จ (E-Receipt)" };
    expect(row("ค่าลงทะเบียนรอการอนุมัติ").queryByRole("button", receiptButton)).toBeNull();
    expect(row("ค่าลงทะเบียนที่อนุมัติแล้ว").queryByRole("button", receiptButton)).toBeNull();
    expect(row("ค่าลงทะเบียนรอตรวจสอบ").queryByRole("button", receiptButton)).toBeNull();
    fireEvent.click(row("หลักสูตรดูแลผู้ป่วยโรคเรื้อรัง").getByRole("button", receiptButton));

    const dialog = within(screen.getByRole("dialog", { name: /E-receipt/ }));
    expect(dialog.getByText("RC-2569-SC-1")).toBeTruthy();
    expect(dialog.getByText("สถาบันฝึกอบรมโรงพยาบาลศิริราช")).toBeTruthy();
    expect(dialog.getByText("4,500.00 บาท")).toBeTruthy();
    expect(dialog.getByText("CONFIRMED-REF")).toBeTruthy();
    expect(dialog.queryByText("REJECTED-REF")).toBeNull();
    expect(dialog.getByText(/เอกสารจำลอง/)).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: "พิมพ์ใบเสร็จ" }));
    expect(print).toHaveBeenCalledOnce();
    fireEvent.click(dialog.getByRole("button", { name: "ดาวน์โหลด PDF" }));
    await waitFor(() => expect(downloadMockReceiptPdf).toHaveBeenCalledWith(expect.objectContaining({
      number: "RC-2569-SC-1", documentReference: "INV-PAID", paymentReference: "CONFIRMED-REF",
      amount: 4_500, paidAt: "2026-09-03T00:00:00Z",
    })));
    expect(portal.db.submitStudentPayment).not.toHaveBeenCalled();
  });

  it("shows a receipt for legacy paid invoices without a saved number or payment record", () => {
    render(<FinancePage />);
    fireEvent.click(row("ค่าลงทะเบียนย้อนหลัง").getByRole("button", { name: "ดาวน์โหลดใบเสร็จ (E-Receipt)" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("RC-2569-LEGACY")).toBeTruthy();
    expect(dialog.getByText("1,000.00 บาท")).toBeTruthy();
  });

  it("prints and downloads the saved registration fee, late fee and total on separate rows", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {
      const printable = within(document.querySelector<HTMLElement>("[data-mock-receipt]")!);
      expect(printable.getByText("ค่าปรับชำระล่าช้า").nextElementSibling?.textContent).toBe("250.00 บาท");
    });
    render(<FinancePage />);
    fireEvent.click(row("ค่าลงทะเบียนที่ชำระล่าช้า").getByRole("button", { name: "ดาวน์โหลดใบเสร็จ (E-Receipt)" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("ค่าลงทะเบียน").nextElementSibling?.textContent).toBe("3,000.00 บาท");
    expect(dialog.getByText("ค่าปรับชำระล่าช้า").nextElementSibling?.textContent).toBe("250.00 บาท");
    expect(dialog.getByText("ยอดที่ชำระ").nextElementSibling?.textContent).toBe("3,250.00 บาท");
    fireEvent.click(dialog.getByRole("button", { name: "พิมพ์ใบเสร็จ" }));
    expect(print).toHaveBeenCalledOnce();
    fireEvent.click(dialog.getByRole("button", { name: "ดาวน์โหลด PDF" }));
    await waitFor(() => expect(downloadMockReceiptPdf).toHaveBeenCalledWith(expect.objectContaining({
      baseAmount: 3_000, lateFee: 250, amount: 3_250,
    })));
  });
});
