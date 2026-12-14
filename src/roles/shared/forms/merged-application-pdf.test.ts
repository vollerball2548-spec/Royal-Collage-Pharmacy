// @vitest-environment node

import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import type { FileValue } from "@/domain/forms/schema";
import { applicantAttachments, mergeApplicationPdf } from "./merged-application-pdf";

const pdf = { name: "เอกสารการศึกษา.pdf", type: "application/pdf", size: 123, uploadedAt: "2026-12-04", ref: "pcor-file:degree" };
const image: FileValue = {
  name: "รูปถ่าย.png", type: "image/png", size: 68, uploadedAt: "2026-12-04",
  dataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL1sAAAAASUVORK5CYII=",
};

describe("PDF ใบสมัครรวมเอกสารแนบ", () => {
  it("รวบรวมไฟล์รายข้อและตัดไฟล์ซ้ำระหว่างคำตอบกับรายการเอกสาร", () => {
    expect(applicantAttachments({
      documents: [{ documentId: "degree", label: "วุฒิการศึกษา", required: true, file: pdf, status: "pending" }],
      answers: { degree: pdf, evidence: { item: { file: image } } },
    })).toEqual([pdf, image]);
  });

  it("คงหน้าใบสมัครไว้ก่อน แล้วต่อทุกหน้าของ PDF และแปลงรูปเป็นอีกหนึ่งหน้า", async () => {
    const form = await PDFDocument.create();
    form.addPage([400, 500]);
    const attachment = await PDFDocument.create();
    attachment.addPage([111, 211]);
    attachment.addPage([112, 212]);
    const data = await attachment.save();
    const get = vi.fn(async () => new Blob([Uint8Array.from(data)], { type: pdf.type }));
    const result = await PDFDocument.load(await mergeApplicationPdf(form, [pdf, image], { get }));
    expect(get).toHaveBeenCalledWith(pdf.ref);
    expect(result.getPageCount()).toBe(4);
    expect(result.getPages().slice(0, 3).map((page) => page.getWidth())).toEqual([400, 111, 112]);
  });

  it("แจ้งชื่อไฟล์ที่เปิดไม่ได้แทนการส่งออก PDF ที่เอกสารไม่ครบ", async () => {
    const form = await PDFDocument.create();
    form.addPage();
    await expect(mergeApplicationPdf(form, [pdf], { get: async () => { throw new Error("ไม่พบไฟล์"); } })).rejects.toThrow(pdf.name);
  });
});
