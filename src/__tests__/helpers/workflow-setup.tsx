import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { PDFDocument } from "pdf-lib";
import type { ReactElement } from "react";
import { expect } from "vitest";

import AdminSettingsPage from "@/app/admin/settings/page";
import MemberFinancePage from "@/app/member/finance/page";
import HomePage from "@/app/page";
import StaffAnnouncementsPage from "@/app/staff/announcements/page";
import StaffFinancePage from "@/app/staff/finance/page";
import { listPublicAnnouncements } from "@/domain/announcements";
import type { Settings } from "@/providers/mock-db-provider";
import { readAuditEvents } from "@/roles/shared/features/audit";
import type { RegistrationInvoice } from "@/roles/shared/features/finance";

type ShowPage = (account: "admin" | "officer" | "student" | null, page: ReactElement) => unknown;
type AssertDownload = (fileName: string, bytes: Uint8Array, clickDownload: () => void) => void | Promise<void>;

async function createPdfFile(fileName: string, title: string) {
  const document = await PDFDocument.create();
  document.setTitle(title);
  document.addPage().drawText(title);
  const bytes = new Uint8Array(await document.save());
  return { bytes, file: new File([bytes], fileName, { type: "application/pdf" }) };
}

export async function announceAndConfigure({
  show,
  assertDownload,
  term = "1/2569",
  opensAt = "2026-12-01T09:00",
  closesAt = "2026-12-07T16:30",
}: {
  show: ShowPage;
  assertDownload: AssertDownload;
  term?: string;
  opensAt?: string;
  closesAt?: string;
}) {
  const reason = "กำหนดช่วงรับชำระตามปฏิทินภาคการศึกษา";
  await show("admin", <AdminSettingsPage />);
  const saveRegistration = screen.getByRole<HTMLButtonElement>("button", { name: "บันทึกช่วงลงทะเบียน" });
  await waitFor(() => expect(saveRegistration.closest("fieldset")?.disabled).toBe(false));
  fireEvent.change(screen.getByLabelText("วันและเวลาเปิดลงทะเบียน"), { target: { value: "2026-12-01T09:00" } });
  fireEvent.change(screen.getByLabelText("วันและเวลาปิดลงทะเบียน"), { target: { value: "2026-12-20T16:30" } });
  fireEvent.change(screen.getByLabelText("เหตุผลที่เปลี่ยนช่วงลงทะเบียน"), { target: { value: "เปิดรอบทดสอบลงทะเบียนรายวิชา" } });
  fireEvent.click(saveRegistration);
  await waitFor(() => expect((JSON.parse(window.localStorage.getItem("mock_settings") ?? "{}") as Settings).registrationClosesAt).toBe("2026-12-20T16:30:00+07:00"));

  fireEvent.change(await screen.findByLabelText("ภาคการศึกษา"), { target: { value: term } });
  const save = screen.getByRole<HTMLButtonElement>("button", { name: "บันทึกช่วงรับชำระเงิน" });
  const paymentSettings = within(save.form!);
  await waitFor(() => expect(save.closest("fieldset")?.disabled).toBe(false));
  fireEvent.change(paymentSettings.getByLabelText("วันและเวลาเปิดรับชำระ"), { target: { value: opensAt } });
  fireEvent.change(paymentSettings.getByLabelText("วันและเวลาปิดรับชำระปกติ"), { target: { value: closesAt } });
  fireEvent.change(paymentSettings.getByLabelText("เหตุผลการเปลี่ยนแปลง"), { target: { value: reason } });
  fireEvent.click(save);

  const localInstant = (value: string) => `${value.length === 16 ? `${value}:00` : value}+07:00`;
  const policy = { term, opensAt: localInstant(opensAt), closesAt: localInstant(closesAt), graceDays: 14, lateFee: 500 };
  await waitFor(() => {
    const settings = JSON.parse(window.localStorage.getItem("mock_settings") ?? "{}") as Settings;
    expect(settings.registrationPaymentPolicies?.[term]).toEqual(policy);
  });
  expect(readAuditEvents()).toContainEqual(expect.objectContaining({
    actor: expect.objectContaining({ role: "super_admin" }),
    action: "business_record.update",
    resource: expect.objectContaining({ type: "system_setting", id: `registrationPaymentPolicy:${term}` }),
    after: policy,
    reason,
  }));

  const title = `ประกาศรับสมัครผู้เข้าฝึกอบรม ภาค ${term}`;
  const summary = "กำหนดการรับชำระค่าลงทะเบียนเรียนและเงื่อนไขการชำระล่าช้า";
  const fileName = "registration-payment-announcement.pdf";
  const { bytes, file } = await createPdfFile(fileName, `Registration payment window: ${term}`);
  await show("officer", <StaffAnnouncementsPage />);
  fireEvent.change(await screen.findByLabelText("ชื่อประกาศ"), { target: { value: title } });
  fireEvent.change(screen.getByLabelText("หมวดหมู่"), { target: { value: "recruitment" } });
  fireEvent.change(screen.getByLabelText("สรุปประกาศ"), { target: { value: summary } });
  fireEvent.change(screen.getByLabelText("ไฟล์ PDF ประกาศ"), { target: { files: [file] } });
  fireEvent.click(screen.getByRole("button", { name: "เผยแพร่ประกาศ" }));
  await screen.findByText("เผยแพร่ประกาศใหม่เรียบร้อยแล้ว");
  const announcement = listPublicAnnouncements(window.localStorage).find((item) => item.title === title);
  expect(announcement).toMatchObject({
    category: "recruitment",
    summary,
    attachment: { name: fileName, type: "application/pdf", size: file.size, ref: expect.stringMatching(/^pcor-file:/) },
  });

  await show(null, <HomePage />);
  fireEvent.click(await screen.findByRole("button", { name: "ประกาศรับสมัคร" }));
  expect(await screen.findByRole("heading", { name: title })).toBeTruthy();
  expect(screen.getByText(summary)).toBeTruthy();
  const download = screen.getByRole("button", { name: `ดาวน์โหลด PDF: ${title}` });
  await assertDownload(fileName, bytes, () => { fireEvent.click(download); });
  return { policy, announcement };
}

async function findMemberInvoice(invoiceId: string) {
  const invoice = await screen.findByText(invoiceId);
  return within(invoice.closest("tr")!);
}

function readInvoice(invoiceId: string) {
  const invoices = JSON.parse(window.localStorage.getItem("mock_registration_invoices") ?? "[]") as RegistrationInvoice[];
  return invoices.find((invoice) => invoice.id === invoiceId);
}

export async function verifyTuition({
  show,
  invoiceId,
  assertReceiptDownload,
}: {
  show: ShowPage;
  invoiceId: string;
  assertReceiptDownload?: (fileName: string, clickDownload: () => void) => void | Promise<void>;
}) {
  const referenceNo = "WORKFLOW-TUITION-30500";
  const fileName = "registration-payment-evidence.pdf";
  const { bytes, file } = await createPdfFile(fileName, `PromptPay evidence: ${referenceNo}`);
  await show("student", <MemberFinancePage />);
  const due = await findMemberInvoice(invoiceId);
  expect(due.getByText(/อยู่ในช่วงชำระล่าช้าถึง/)).toBeTruthy();
  expect(due.getByText("฿30,500")).toBeTruthy();
  expect(due.getByText("รวมค่าปรับ ฿500")).toBeTruthy();
  expect(due.queryByRole("button", { name: /ดาวน์โหลดใบเสร็จ/ })).toBeNull();
  fireEvent.click(due.getByRole("button", { name: "ชำระเงิน" }));

  const paymentForm = within(await screen.findByRole("dialog", { name: /ส่งหลักฐานการชำระเงินด้วยพร้อมเพย์/ }));
  expect(paymentForm.getByText("ยอดลงทะเบียน").nextElementSibling?.textContent).toBe("฿30,000");
  expect(paymentForm.getByText("ค่าปรับชำระล่าช้า").nextElementSibling?.textContent).toBe("฿500");
  expect(paymentForm.getByText("ยอดชำระรวม").nextElementSibling?.textContent).toBe("฿30,500");
  fireEvent.change(paymentForm.getByLabelText("เลขอ้างอิงการชำระเงิน"), { target: { value: referenceNo } });
  fireEvent.change(paymentForm.getByLabelText(/หลักฐานการชำระเงิน/, { selector: "input" }), { target: { files: [file] } });
  fireEvent.click(paymentForm.getByRole("button", { name: "ส่งหลักฐานการชำระเงิน" }));
  await screen.findByRole("heading", { name: "ส่งหลักฐานการชำระเงินแล้ว" });
  fireEvent.click(screen.getByRole("button", { name: "เสร็จสิ้น" }));
  expect(due.getByText("รอตรวจสอบการชำระเงิน")).toBeTruthy();
  expect(due.queryByRole("button", { name: "ชำระเงิน" })).toBeNull();
  expect(readInvoice(invoiceId)?.receiptNo).toBeUndefined();

  await show("officer", <StaffFinancePage />);
  const staffInvoice = await screen.findByText(invoiceId, { selector: "article p" });
  const staffRow = within(staffInvoice.closest("article")!);
  expect(staffRow.getByText("รอตรวจหลักฐาน")).toBeTruthy();
  expect(staffRow.getByText("฿30,500")).toBeTruthy();
  fireEvent.click(staffRow.getByRole("button", { name: `ยืนยันรับชำระ ${invoiceId}` }));
  const review = within(await screen.findByRole("dialog", { name: "ยืนยันหลักฐานการชำระเงิน" }));
  const proof = review.getByRole("link", { name: `เปิดหลักฐาน ${fileName} ของ ${invoiceId}` });
  expect(proof.getAttribute("href")).toBe(`data:application/pdf;base64,${Buffer.from(bytes).toString("base64")}`);
  const reason = "ตรวจสอบหลักฐานพร้อมเพย์และยอดค่าลงทะเบียนรวมค่าปรับแล้ว";
  fireEvent.change(review.getByLabelText(/เหตุผล/), { target: { value: reason } });
  fireEvent.click(review.getByRole("button", { name: "ยืนยันการบันทึก" }));
  await staffRow.findByText("รับชำระแล้ว");
  const invoice = readInvoice(invoiceId);
  expect(invoice).toMatchObject({
    status: "paid",
    paidBreakdown: { baseAmount: 30_000, lateFee: 500, total: 30_500 },
    receiptNo: expect.stringMatching(/^RC-/),
  });
  expect(readAuditEvents()).toContainEqual(expect.objectContaining({
    actor: expect.objectContaining({ role: "royal_college_staff" }),
    action: "payment.review_approved",
    resource: expect.objectContaining({ type: "invoice", id: invoiceId }),
    reason,
    evidenceReference: referenceNo,
  }));

  await show("student", <MemberFinancePage />);
  const paid = await findMemberInvoice(invoiceId);
  expect(paid.getByText("ชำระแล้ว")).toBeTruthy();
  fireEvent.click(paid.getByRole("button", { name: "ดาวน์โหลดใบเสร็จ (E-Receipt)" }));
  const receipt = within(await screen.findByRole("dialog", { name: /E-receipt/ }));
  expect(receipt.getByText(invoice!.receiptNo!)).toBeTruthy();
  expect(receipt.getByText(referenceNo)).toBeTruthy();
  expect(receipt.getByText("30,000.00 บาท")).toBeTruthy();
  expect(receipt.getByText("500.00 บาท")).toBeTruthy();
  expect(receipt.getByText("30,500.00 บาท")).toBeTruthy();
  if (assertReceiptDownload) {
    const download = receipt.getByRole("button", { name: "ดาวน์โหลด PDF" });
    await assertReceiptDownload(`mock-receipt-${invoice!.receiptNo}.pdf`, () => { fireEvent.click(download); });
  }
  fireEvent.click(receipt.getByRole("button", { name: "ปิดหน้าต่าง" }));
}
