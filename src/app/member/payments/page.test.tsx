import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Application, PaymentRecord } from "@/domain/applications/model";
import PaymentsPage from "./page";

const processedAt = "2026-09-03T00:00:00Z";

function payment(status: PaymentRecord["status"], reference: string): PaymentRecord {
  return { purpose: "application_fee", status, reference, amount: 1_250, adapter: "mock", chargeId: reference, processedAt };
}

function application(id: string, patch: Partial<Application> = {}): Application {
  return {
    id, applicantId: "student-test", applicantName: "ผู้สมัครทดสอบ", kind: "entrance_exam",
    status: "under_review", templateId: "entrance", templateVersion: 1, licenseNumber: "ภ.00000",
    offeringId: "test-course", offeringTitle: "หลักสูตรทดสอบ", collegeCode: "CPAT",
    createdAt: processedAt, updatedAt: processedAt, context: {}, answers: {}, documents: [],
    payments: [], history: [], fees: { application: 1_250 }, ...patch,
  };
}

vi.mock("@/roles/shared/forms/use-applications", () => ({
  useApplicationActor: () => ({ userId: "student-test" }),
  useApplications: () => ({
    isReady: true,
    applications: [
      application("APP-TEST", { payments: [
        payment("paid", "PAID-REF"),
        payment("pending", "PENDING-REF"),
        payment("failed", "FAILED-REF"),
      ] }),
      application("APP-DUE", { status: "awaiting_payment" }),
      application("APP-OTHER", { applicantId: "other-student", payments: [payment("paid", "OTHER-REF")] }),
    ],
  }),
}));

afterEach(cleanup);

it("shows a mock receipt for the current applicant's successful payment only", () => {
  render(<PaymentsPage />);
  const receiptButton = { name: "ดาวน์โหลดใบเสร็จ (E-Receipt)" };
  expect(screen.getAllByRole("button", receiptButton)).toHaveLength(1);
  for (const reference of ["PENDING-REF", "FAILED-REF", "APP-DUE"]) {
    const paymentRow = within(screen.getByText(reference).closest("tr")!);
    expect(paymentRow.queryByRole("button", receiptButton)).toBeNull();
  }
  expect(screen.queryByText("OTHER-REF")).toBeNull();

  const paidRow = within(screen.getByText("PAID-REF").closest("tr")!);
  fireEvent.click(paidRow.getByRole("button", receiptButton));
  const dialog = within(screen.getByRole("dialog", { name: /E-receipt/ }));
  expect(dialog.getByText("MOCK-APP-TEST-0")).toBeTruthy();
  expect(dialog.getByText("PAID-REF")).toBeTruthy();
  expect(dialog.getByText("ผู้สมัครทดสอบ")).toBeTruthy();
  expect(dialog.getByText("ค่าสมัคร · หลักสูตรทดสอบ")).toBeTruthy();
  expect(dialog.getByText("1,250.00 บาท")).toBeTruthy();
  expect(dialog.getByText(/เอกสารจำลอง/)).toBeTruthy();
  expect(dialog.getByRole("button", { name: "ดาวน์โหลด PDF" })).toBeTruthy();
  expect(dialog.getByRole("button", { name: "พิมพ์ใบเสร็จ" })).toBeTruthy();
});
