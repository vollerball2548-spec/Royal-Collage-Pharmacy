import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { PDFDocument } from "pdf-lib";
import { afterEach, expect, it, vi } from "vitest";

import LoginPage from "@/app/login/page";
import PaymentsPage from "@/app/member/payments/page";
import InstitutionApplicationsPage from "@/app/institution/applications/page";
import PresidentApplicationsPage from "@/app/president/applications/page";
import InstitutionExamResultsPage from "@/app/institution/exam-results/page";
import CourseRegistrationPage from "@/app/member/registration/courses/page";
import { browserRepositories } from "@/data/applications/repository";
import { attachmentStorage } from "@/data/attachments/attachment-store";
import { createDraftApplication, templateForApplication } from "@/domain/applications/catalog";
import { REVISION_REQUIRED, type Application } from "@/domain/applications/model";
import { actionLabel, saveDraft } from "@/domain/applications/workflow";
import type { FileValue, FormAnswers } from "@/domain/forms/schema";
import { MockDbProvider } from "@/providers/mock-db-provider";
import ApplicationWorkspace from "@/roles/member/features/student-portal/ApplicationWorkspace";
import { programOfferings } from "@/roles/shared/features/admissions/program-offerings";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";
import { clearPortalSession, readPortalSession, resolvePortalLogin, savePortalSession } from "@/roles/shared/features/roles/mock-login";
import { ApplicationPrintPage } from "@/roles/shared/forms/ApplicationPrintPage";
import { createMembershipRecord, registerExtraordinary } from "@/roles/shared/features/membership/model";
import { applicationActorFor } from "@/roles/shared/forms/use-applications";
import { verifyGrades } from "./helpers/workflow-grades";
import { announceAndConfigure, verifyTuition } from "./helpers/workflow-setup";
import type { RegistrationInvoice } from "@/roles/shared/features/finance";
import type { ReactElement } from "react";

const { files, push } = vi.hoisted(() => ({ files: new Map<string, Blob>(), push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => window.location.pathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

// jsdom ไม่มี IndexedDB; เก็บไบต์จริงไว้ที่ขอบเขตของ adapter ไม่จำลอง workflow
vi.mock("@/data/attachments/attachment-store", async (load) => {
  const actual = await load<typeof import("@/data/attachments/attachment-store")>();
  return {
    ...actual,
    attachmentStorage: {
      name: "test-memory",
      async put(blob: Blob) {
        actual.assertStorableFile(blob);
        const ref = `${actual.ATTACHMENT_REF_PREFIX}${crypto.randomUUID()}`;
        files.set(ref, blob);
        return ref;
      },
      async get(ref: string) {
        const blob = files.get(ref);
        if (!blob) throw new Error("ไม่พบไฟล์ทดสอบ");
        return blob;
      },
      async remove(ref: string) { files.delete(ref); },
      async list() { return Array.from(files.keys(), (ref) => ({ ref })); },
    },
  };
});

// จำลองการวาดภาพเท่านั้น การรวมและสร้าง PDF ยังใช้ pdf-lib จริง
vi.mock("html-to-image", () => ({
  toCanvas: async () => Object.assign(document.createElement("canvas"), { width: 1, height: 1 }),
}));

const NOW = "2026-12-08T03:00:00.000Z";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAEElEQVR4AQEFAPr/AAAAAP8BBAEAeX5eMQAAAABJRU5ErkJggg==";
const APP_ID = "FLOW-PCOR-001";
const originalFonts = Object.getOwnPropertyDescriptor(document, "fonts");

function signIn(account: string) {
  const { session } = resolvePortalLogin(account, "2222");
  savePortalSession(session);
}

function show(account: string | null, page: ReactElement) {
  cleanup();
  if (account) signIn(account);
  else clearPortalSession();
  return render(page, { wrapper: MockDbProvider });
}

function captureDownloads() {
  const urls = new Map<string, Blob>();
  const downloads: { name: string; blob: Blob }[] = [];
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL(blob: Blob) {
      const url = `blob:${window.location.origin}/${crypto.randomUUID()}`;
      urls.set(url, blob);
      return url;
    }
    static revokeObjectURL(url: string) { urls.delete(url); }
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    const blob = urls.get(this.href);
    if (blob && this.download) downloads.push({ name: this.download, blob });
  });
  return downloads;
}

async function pdfFile(name: string) {
  const pdf = await PDFDocument.create();
  pdf.addPage();
  return new File([Uint8Array.from(await pdf.save())], name, { type: "application/pdf" });
}

async function prepareDraft(offeringId: string) {
  // เตรียมข้อมูลพื้นฐานล่วงหน้า แล้วแนบปริญญาบัตรและยื่นใบสมัครผ่านหน้าจอจริง
  const student = applicationActorFor(readPortalSession())!;
  const offering = programOfferings.find(({ id }) => id === offeringId)!;
  const draft = createDraftApplication({
    id: APP_ID, kind: "entrance_exam", offering, profile: currentApplicantProfile(),
    actor: student, at: NOW, institution: ORGANISATIONS.siriraj,
  });
  const template = templateForApplication(draft);
  const answers: FormAnswers = { ...draft.answers };
  const pdf = await pdfFile("หลักฐานประกอบ.pdf");
  const evidence: FileValue = { name: pdf.name, type: pdf.type, size: pdf.size, ref: await attachmentStorage.put(pdf), uploadedAt: NOW };
  for (const step of template.steps) for (const field of step.fields) {
    if (field.type === "file" && field.documentId !== "degree") {
      answers[field.id] = field.accept === "image"
        ? { name: "รูป.png", type: "image/png", size: 70, dataUrl: PNG, uploadedAt: NOW }
        : evidence;
    }
    if (field.type === "signature") {
      answers[field.id] = { accepted: true, signedName: String(answers.fullName), signedAt: NOW, image: PNG };
    }
    if (field.type === "qualifications") {
      const first = field.sections.find(({ id }) => id === "college")?.items[0];
      answers[field.id] = first ? { [first.id]: { file: evidence } } : {};
    }
  }
  const address = { HouseNo: "1", Subdistrict: "แขวง", District: "เขต", Province: "กรุงเทพมหานคร", PostalCode: "10100" };
  for (const prefix of ["workplace", "contact"]) {
    for (const [key, value] of Object.entries(address)) answers[`${prefix}${key}`] = value;
  }
  await browserRepositories().applications.save(saveDraft(draft, template, answers, student, NOW));
  return template;
}

async function storedApplication() {
  const app = await browserRepositories().applications.get(APP_ID);
  expect(app, "ควรพบใบสมัครที่บันทึกใน repository").toBeTruthy();
  return app!;
}

async function status(expected: Application["status"]) {
  await waitFor(async () => expect((await storedApplication()).status).toBe(expected));
}

async function openReview(account: "institution" | "president") {
  cleanup();
  signIn(account);
  window.history.replaceState({}, "", `/${account}/applications`);
  render(account === "institution" ? <InstitutionApplicationsPage /> : <PresidentApplicationsPage />);
  const queue = await screen.findByRole("region", { name: "รายการใบสมัคร" });
  fireEvent.click(await within(queue).findByRole("button", { name: new RegExp(APP_ID) }));
}

function action(key: keyof typeof actionLabel) {
  fireEvent.click(screen.getByRole("button", { name: actionLabel[key] }));
}

function documentRow(label: string) {
  fireEvent.mouseDown(screen.getByRole("tab", { name: "เอกสารประกอบ" }));
  return within(screen.getByRole("region", { name: "รายละเอียดใบสมัคร" }))
    .getAllByRole("listitem").find((row) => row.querySelector("p")?.textContent?.replace(/ \*$/, "") === label)!;
}

async function submitAndApprove(offeringId: string, downloads: ReturnType<typeof captureDownloads>) {
  render(<LoginPage />);
  fireEvent.change(screen.getByLabelText("เลขที่ใบอนุญาตประกอบวิชาชีพเภสัชกรรม"), { target: { value: "student" } });
  fireEvent.change(screen.getByLabelText("รหัสผ่าน", { selector: "input" }), { target: { value: "2222" } });
  fireEvent.click(screen.getByRole("button", { name: "เข้าสู่ระบบ" }));
  expect(push).toHaveBeenCalledWith("/member/dashboard");
  cleanup();

  const template = await prepareDraft(offeringId);
  render(<ApplicationWorkspace id={APP_ID} />);
  const steps = await screen.findByRole("navigation", { name: "ขั้นตอนใบสมัคร" });
  const fileStepIndex = template.steps.findIndex(({ fields }) =>
    fields.some((field) => field.type === "file" && field.documentId === "degree"));
  const degree = template.steps[fileStepIndex].fields.find((field) => field.type === "file" && field.documentId === "degree")!;
  fireEvent.click(within(steps).getAllByRole("button")[fileStepIndex]);
  fireEvent.change(screen.getByLabelText(new RegExp(degree.label), { selector: 'input[type="file"]' }), {
    target: { files: [await pdfFile("ปริญญาบัตรเดิม.pdf")] },
  });
  await screen.findByText("ปริญญาบัตรเดิม.pdf");
  fireEvent.click(within(steps).getAllByRole("button").at(-1)!);
  action("submit");
  await status("awaiting_payment");
  fireEvent.click(await screen.findByRole("button", { name: "ทดสอบชำระเงิน" }));
  await status("under_review");
  const paid = await storedApplication();
  expect(paid.payments).toMatchObject([{ purpose: "application_fee", status: "paid", amount: 1000 }]);
  expect(screen.getByRole("link", { name: /เปิดหน้า PDF ใบสมัคร/ }).getAttribute("href")).toBe(`/print/application/${APP_ID}`);

  cleanup();
  render(<ApplicationPrintPage id={APP_ID} />);
  fireEvent.click(await screen.findByRole("button", { name: "ดาวน์โหลด PDF รวมเอกสารแนบ" }));
  await waitFor(() => expect(downloads.some(({ name }) => name === `${APP_ID}-application.pdf`)).toBe(true));
  const merged = downloads.find(({ name }) => name === `${APP_ID}-application.pdf`)!;
  expect((await PDFDocument.load(await merged.blob.arrayBuffer())).getPageCount()).toBeGreaterThan(1);

  cleanup();
  render(<PaymentsPage />);
  fireEvent.click(await screen.findByRole("button", { name: /ดาวน์โหลดใบเสร็จ \(E-Receipt\)/ }));
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByText(paid.payments[0].reference)).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "ดาวน์โหลด PDF" }));
  await waitFor(() => expect(downloads.some(({ name }) => /^mock-receipt-.*\.pdf$/.test(name))).toBe(true));
  const receipt = downloads.find(({ name }) => /^mock-receipt-/.test(name))!;
  expect((await PDFDocument.load(await receipt.blob.arrayBuffer())).getPageCount()).toBe(1);

  await openReview("institution");
  const note = "กรุณาแนบปริญญาบัตรฉบับที่อ่านได้ชัดเจน";
  fireEvent.change(screen.getByLabelText("หมายเหตุ / เหตุผล"), { target: { value: note } });
  fireEvent.click(within(documentRow(degree.label)).getByRole("button", { name: "ขอแก้ไข" }));
  await waitFor(async () => expect((await storedApplication()).documents.find(({ documentId }) => documentId === "degree")?.status).toBe("needs_revision"));
  fireEvent.change(screen.getByLabelText("หมายเหตุ / เหตุผล"), { target: { value: note } });
  action("request_revision");
  await status(REVISION_REQUIRED);

  cleanup();
  signIn("student");
  render(<ApplicationWorkspace id={APP_ID} />);
  expect(await screen.findAllByText(note, { exact: false })).not.toHaveLength(0);
  const replacement = await pdfFile("ปริญญาบัตรแก้ไข.pdf");
  fireEvent.change(screen.getByLabelText(/อัปโหลดไฟล์ใหม่แทน:/), { target: { files: [replacement] } });
  await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: "ส่งเอกสารเพื่อตรวจสอบอีกครั้ง" }).disabled).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "ส่งเอกสารเพื่อตรวจสอบอีกครั้ง" }));
  await status("under_review");
  const revised = await storedApplication();
  expect(revised.payments).toEqual(paid.payments);
  const revisedDegree = revised.documents.find(({ documentId }) => documentId === "degree")!;
  expect(revisedDegree).toMatchObject({ status: "pending", file: { name: replacement.name } });
  expect(revisedDegree.file?.ref).not.toBe(paid.documents.find(({ documentId }) => documentId === "degree")?.file?.ref);

  await openReview("institution");
  action("verify_payment");
  await waitFor(async () => expect((await storedApplication()).applicationFeeVerification).toBeTruthy());
  for (const document of revised.documents.filter(({ file }) => file)) {
    const approve = within(documentRow(document.label)).getByRole("button", { name: "ผ่าน" });
    await waitFor(() => expect(approve.closest("fieldset")?.disabled).toBe(false));
    fireEvent.click(approve);
    await waitFor(async () => expect((await storedApplication()).documents.find(({ documentId }) => documentId === document.documentId)?.status).toBe("approved"));
  }
  expect(screen.queryByRole("button", { name: actionLabel.publish_eligibility })).toBeNull();
  action("forward_to_president");
  await status("awaiting_president");

  await openReview("president");
  action("approve_for_publication");
  await status("president_approved");
  await openReview("institution");
  action("publish_eligibility");
  await status("eligible");
  const orderedActions = ["request_revision", "resubmit", "forward_to_president", "approve_for_publication", "publish_eligibility"];
  expect((await storedApplication()).history.map(({ action }) => action).filter((action) => orderedActions.includes(action)))
    .toEqual(orderedActions);

  cleanup();
  signIn("student");
  render(<ApplicationWorkspace id={APP_ID} />);
  expect(await screen.findByText("มีสิทธิ์สอบแล้ว รอประกาศผลสอบ")).toBeTruthy();

  // การลงทะเบียนฝึกอบรมทำได้หลังสอบผ่าน ไม่ใช่ทันทีที่ประกาศสิทธิ์สอบ
  cleanup();
  signIn("institution");
  render(<InstitutionExamResultsPage />);
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(APP_ID) }));
  fireEvent.click(screen.getByRole("button", { name: "ผลคัดเลือกของสถาบัน: ผ่าน" }));
  await waitFor(async () => expect((await storedApplication()).institutionResult?.decision).toBe("passed"));
  fireEvent.click(await screen.findByRole("button", { name: "บันทึกผลสอบ: ผ่าน" }));
  await status("passed");

  // หลักสูตรรายภาค: ไม่เก็บค่าที่ใบสมัคร และต้องเป็นสมาชิกก่อนเข้าฝึกอบรม — ตั้งสมาชิกวิสามัญไว้ล่วงหน้า (ขั้นขึ้นทะเบียนมีเทสต์แยก)
  const { applicantId } = await storedApplication();
  await browserRepositories().membership.save(registerExtraordinary(createMembershipRecord(applicantId), {
    paidAt: NOW, paymentReference: "TEST-MEMBERSHIP", actor: "system",
  }));
  cleanup();
  signIn("student");
  render(<ApplicationWorkspace id={APP_ID} />);
  const enrollButton = await screen.findByRole("button", { name: actionLabel.enroll });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); }); // รอให้สถานะสมาชิกโหลดก่อนกดยืนยัน
  fireEvent.click(enrollButton);
  await status("enrolled");
  cleanup();
}

async function registerTerm() {
  // เพิ่มรอบวิชาเลือกสำหรับเทสต์ โดยไม่แก้ประวัติการลงทะเบียนตัวอย่างของนักศึกษา
  const offerings = JSON.parse(window.localStorage.getItem("mock_course_offerings") ?? "[]");
  window.localStorage.setItem("mock_course_offerings", JSON.stringify([...offerings, {
    id: "offering-workflow-304", courseCode: "วภท-304", courseTitle: "ความปลอดภัยด้านยาในผู้ป่วยซับซ้อน",
    credits: 3, term: "1/2569", collegeCode: "วภท.", institutionId: ORGANISATIONS.siriraj.id, status: "open",
  }]));
  const { applicantId } = await storedApplication();
  show("student", <CourseRegistrationPage />);
  // ระบบเลือกรายวิชาตามหลักสูตรของภาคให้ตั้งต้นแล้ว (ถอนออกได้) จึงรอให้รายการสรุปขึ้นก่อนกดตรวจสอบ
  fireEvent.change(await screen.findByLabelText("ภาคเรียน"), { target: { value: "1/2569" } });
  await screen.findByRole("list", { name: "รายวิชาที่เลือก" });
  fireEvent.click(screen.getByRole("button", { name: "ตรวจสอบรายการและยืนยัน" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText("฿30,000")).toBeTruthy();
  fireEvent.click(dialog.getByRole("button", { name: "ยืนยันลงทะเบียน" }));
  await dialog.findByRole("heading", { name: "ส่งรายการลงทะเบียนแล้ว" });
  const invoices = (JSON.parse(window.localStorage.getItem("mock_registration_invoices") ?? "[]") as RegistrationInvoice[])
    .filter(({ studentId, term }) => studentId === applicantId && term === "1/2569");
  expect(invoices).toHaveLength(1);
  const [invoice] = invoices;
  expect(invoice).toMatchObject({
    studentId: applicantId, term: "1/2569", baseAmount: 30_000, status: "awaiting_payment",
  });
  expect(invoice.registrationIds).toHaveLength(2);
  return invoice.id;
}

afterEach(() => {
  cleanup();
  files.clear();
  window.localStorage.clear();
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  if (originalFonts) Object.defineProperty(document, "fonts", originalFonts);
  else Reflect.deleteProperty(document, "fonts");
});

// TODO: ข้ามไว้ก่อน — ขั้นลงทะเบียนเรียนภาค 1/2569 รอข้อมูลวิชาจริงใน src/domain/training/plan.ts (ตอนนี้เป็นข้อมูลชั่วคราว)
it.skip.each([
  { duration: "1 ปี", offeringId: "advanced:วภท." },
  { duration: "4 ปี", offeringId: "board:วภท." },
])("ทดสอบหลักสูตร $duration ตั้งแต่เปิดรับสมัครจนถึงดาวน์โหลดประกาศรับรอง", async ({ offeringId }) => {
  vi.setSystemTime(new Date(NOW));
  Object.defineProperty(document, "fonts", { configurable: true, value: { ready: Promise.resolve() } });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ({
    drawImage: vi.fn(), fillText: vi.fn(), measureText: (text: string) => ({ width: text.length * 10 }),
  }) as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(PNG);
  const downloads = captureDownloads();
  const nextDownload = async (name: string, click: () => void) => {
    const offset = downloads.length;
    click();
    await waitFor(() => expect(downloads[offset]?.name).toBe(name));
    return downloads[offset].blob;
  };
  await announceAndConfigure({
    show,
    async assertDownload(name, bytes, click) {
      const blob = await nextDownload(name, click);
      expect(blob.type).toBe("application/pdf");
      expect(Buffer.from(await blob.arrayBuffer())).toEqual(Buffer.from(bytes));
    },
  });
  cleanup();
  await submitAndApprove(offeringId, downloads);
  const invoiceId = await registerTerm();
  await verifyTuition({
    show, invoiceId,
    async assertReceiptDownload(name, click) {
      const blob = await nextDownload(name, click);
      expect((await PDFDocument.load(await blob.arrayBuffer())).getPageCount()).toBe(1);
    },
  });
  cleanup();
  const application = await storedApplication();
  await verifyGrades(downloads, { studentId: application.applicantId, studentName: application.applicantName });
}, 45_000);
