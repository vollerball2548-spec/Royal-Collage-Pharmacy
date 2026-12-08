import { PageSizes, PDFDocument } from "pdf-lib";
import { attachmentStorage, type AttachmentStorage } from "@/data/attachments/attachment-store";
import type { Application } from "@/domain/applications/model";
import { isFileValue } from "@/domain/forms/evaluate";
import type { FileValue } from "@/domain/forms/schema";

const A4 = PageSizes.A4;

export function applicantAttachments(application: Pick<Application, "documents" | "answers">) {
  const files: FileValue[] = [];
  const seen = new Set<string>();
  function visit(value: unknown) {
    if (isFileValue(value)) {
      const key = value.ref ?? value.dataUrl ?? JSON.stringify([value.name, value.uploadedAt, value.type, value.size]);
      if (!seen.has(key)) files.push(value);
      seen.add(key);
    } else if (Array.isArray(value)) {
      value.forEach(visit);
    } else if (value && typeof value === "object") {
      Object.values(value).forEach(visit);
    }
  }
  application.documents.forEach((item) => visit(item.file));
  visit(application.answers);
  return files;
}

async function readFile(file: FileValue, storage: Pick<AttachmentStorage, "get">) {
  if (file.ref) {
    const blob = await storage.get(file.ref);
    return { type: blob.type || file.type, bytes: new Uint8Array(await blob.arrayBuffer()) };
  }
  const inline = file.dataUrl?.match(/^data:(application\/pdf|image\/jpeg|image\/png);base64,([A-Za-z0-9+/=]+)$/);
  if (!inline) throw new Error("ไม่พบไฟล์ต้นฉบับ");
  return { type: inline[1], bytes: Uint8Array.from(atob(inline[2]), (character) => character.charCodeAt(0)) };
}

export async function mergeApplicationPdf(
  form: PDFDocument,
  files: readonly FileValue[],
  storage: Pick<AttachmentStorage, "get"> = attachmentStorage,
) {
  for (const file of files) {
    try {
      const { type, bytes } = await readFile(file, storage);
      if (type === "application/pdf") {
        const source = await PDFDocument.load(bytes);
        const pages = await form.copyPages(source, source.getPageIndices());
        if (!pages.length) throw new Error("ไฟล์ไม่มีหน้าเอกสาร");
        pages.forEach((page) => form.addPage(page));
      } else if (type === "image/png" || type === "image/jpeg") {
        const image = type === "image/png" ? await form.embedPng(bytes) : await form.embedJpg(bytes);
        const page = form.addPage(A4);
        const { width, height } = image.scaleToFit(page.getWidth() - 72, page.getHeight() - 72);
        page.drawImage(image, { x: (page.getWidth() - width) / 2, y: (page.getHeight() - height) / 2, width, height });
      } else {
        throw new Error("ไม่รองรับชนิดไฟล์");
      }
    } catch {
      // ไม่ส่งออกฉบับที่ขาดเอกสารโดยไม่แจ้งผู้ใช้
      throw new Error(`รวมไฟล์ «${file.name}» ไม่สำเร็จ กรุณาเปิดจากเบราว์เซอร์ที่ใช้แนบไฟล์ หรือตรวจสอบว่าไฟล์เปิดได้และไม่ติดรหัสผ่าน`);
    }
  }
  return form.save();
}

export async function buildMergedApplicationPdf(article: HTMLElement, application: Application) {
  const { toCanvas } = await import("html-to-image");
  await document.fonts.ready;
  const form = await PDFDocument.create();
  form.setTitle(`ใบสมัคร ${application.id}`);
  const canvas = await toCanvas(article, { pixelRatio: 2, backgroundColor: "#ffffff" });
  if (!canvas.width || !canvas.height) throw new Error("ไม่สามารถสร้างหน้าใบสมัครได้");
  const [pageWidth, pageHeight] = A4;
  const scale = pageWidth / canvas.width;
  const margin = 24;
  const pagePixels = Math.floor((pageHeight - margin * 2) / scale);
  const articleTop = article.getBoundingClientRect().top;
  const pixelRatio = canvas.height / article.getBoundingClientRect().height;
  const breaks = [...article.querySelectorAll(":scope > header, :scope > section, tr")]
    .map((node) => Math.round((node.getBoundingClientRect().top - articleTop) * pixelRatio))
    .sort((a, b) => a - b);
  const strip = document.createElement("canvas");
  strip.width = canvas.width;
  const context = strip.getContext("2d");
  if (!context) throw new Error("ไม่สามารถวาดหน้าใบสมัครได้");
  for (let start = 0; start < canvas.height;) {
    const limit = Math.min(start + pagePixels, canvas.height);
    const end = limit === canvas.height ? limit : (breaks.filter((point) => point <= limit && point >= start + pagePixels / 2).at(-1) ?? limit);
    strip.height = end - start;
    context.drawImage(canvas, 0, start, canvas.width, strip.height, 0, 0, strip.width, strip.height);
    const image = await form.embedPng(strip.toDataURL("image/png"));
    const page = form.addPage(A4);
    page.drawImage(image, { x: 0, y: pageHeight - margin - strip.height * scale, width: pageWidth, height: strip.height * scale });
    start = end;
  }
  return mergeApplicationPdf(form, applicantAttachments(application));
}
