import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { attachmentStorage } from "@/data/attachments/attachment-store";
import type { Application } from "@/domain/applications/model";
import type { FormTemplate } from "@/domain/forms/schema";
import { ApplicationRevisionPanel } from "./ApplicationRevisionPanel";

const template: FormTemplate = {
  id: "test", version: 1, title: "ทดสอบ", paperTitle: [],
  steps: [{ id: "documents", title: "เอกสาร", fields: [
    { id: "degree", type: "file", documentId: "doc-degree", label: "ปริญญาบัตร", accept: "pdf" },
    { id: "license", type: "file", documentId: "doc-license", label: "ใบอนุญาต", accept: "pdf" },
  ] }],
};
const oldFile = { name: "old.pdf", type: "application/pdf", size: 10, uploadedAt: "2026-11-01", ref: "pcor-file:old" };
const application = {
  context: {},
  answers: { degree: oldFile, license: oldFile, firstName: "ผู้สมัคร" },
  documents: [
    { documentId: "doc-degree", label: "ปริญญาบัตร", required: true, status: "needs_revision", note: "ภาพไม่ชัด", file: oldFile },
    { documentId: "doc-license", label: "ใบอนุญาต", required: true, status: "approved", file: oldFile },
  ],
  history: [{ action: "request_revision", note: "ขอสำเนาที่เห็นลายเซ็น" }],
} as unknown as Application;

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("แสดงเหตุผลและให้ส่งได้เมื่อแนบไฟล์ใหม่ครบ โดยไม่เปลี่ยนคำตอบหรือเอกสารที่ผ่านแล้ว", async () => {
  vi.spyOn(attachmentStorage, "put").mockResolvedValue("pcor-file:new");
  const onSubmit = vi.fn();
  render(<ApplicationRevisionPanel application={application} template={template} onSubmit={onSubmit} onDirty={vi.fn()} busy={false} />);
  expect(screen.getByText("ภาพไม่ชัด")).toBeTruthy();
  expect(screen.getByText(/ขอสำเนาที่เห็นลายเซ็น/)).toBeTruthy();
  expect(screen.queryByLabelText("อัปโหลดไฟล์ใหม่แทน: ใบอนุญาต")).toBeNull();
  const submit = screen.getByRole<HTMLButtonElement>("button", { name: "ส่งเอกสารเพื่อตรวจสอบอีกครั้ง" });
  expect(submit.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("อัปโหลดไฟล์ใหม่แทน: ปริญญาบัตร"), {
    target: { files: [new File(["content"], "new.pdf", { type: "application/pdf" })] },
  });
  await waitFor(() => expect(submit.disabled).toBe(false));
  fireEvent.click(submit);
  expect(onSubmit).toHaveBeenCalledWith({
    degree: expect.objectContaining({ name: "new.pdf", ref: "pcor-file:new" }),
    license: oldFile,
    firstName: "ผู้สมัคร",
  });
});
