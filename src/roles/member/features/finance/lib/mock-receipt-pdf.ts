import { PDFDocument, PageSizes } from "pdf-lib";
import { mockReceiptDetails, receiptNotice, receiptTitle, type MockReceipt } from "./mock-receipt";

const canvasWidth = 1240;
const canvasMargin = 80;
const textWidth = canvasWidth - 2 * canvasMargin;
const thaiWords = new Intl.Segmenter("th", { granularity: "word" });

function wrapText(context: CanvasRenderingContext2D, value: string) {
  const lines: string[] = [];
  let line = "";
  for (const { segment } of thaiWords.segment(value)) {
    if (line && context.measureText(line + segment).width > textWidth) {
      lines.push(line.trimEnd());
      line = segment.trimStart();
    } else {
      line += segment;
    }
  }
  lines.push(line.trimEnd());
  return lines;
}

export async function downloadMockReceiptPdf(receipt: MockReceipt) {
  // Canvas uses the portal's Thai font and browser shaping, including stacked vowels and tone marks.
  await document.fonts.ready;
  const fontFamily = getComputedStyle(document.body).fontFamily;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("ไม่สามารถสร้างใบเสร็จ PDF ได้");

  const blocks = [
    { text: receiptTitle, size: 40, weight: 600, spaceAfter: 20 },
    { text: receiptNotice, size: 26, weight: 400, spaceAfter: 40 },
    ...mockReceiptDetails(receipt).map(({ label, value }) => ({
      text: `${label}: ${value}`, size: 30, weight: 400, spaceAfter: 22,
    })),
  ].map(({ text, size, weight, spaceAfter }) => {
    const font = `${weight} ${size}px ${fontFamily}`;
    context.font = font;
    return { font, lines: wrapText(context, text), lineHeight: size * 1.5, spaceAfter };
  });

  canvas.width = canvasWidth;
  canvas.height = 2 * canvasMargin + blocks.reduce((height, block) => (
    height + block.lines.length * block.lineHeight + block.spaceAfter
  ), 0);
  context.textBaseline = "top";
  let y = canvasMargin;
  for (const { font, lines, lineHeight, spaceAfter } of blocks) {
    context.font = font;
    for (const line of lines) {
      context.fillText(line, canvasMargin, y, textWidth);
      y += lineHeight;
    }
    y += spaceAfter;
  }

  const pdf = await PDFDocument.create();
  pdf.setTitle(`${receiptTitle} ${receipt.number}`);
  const page = pdf.addPage(PageSizes.A4);
  const image = await pdf.embedPng(canvas.toDataURL("image/png"));
  const size = image.scaleToFit(page.getWidth(), page.getHeight());
  page.drawImage(image, { ...size, x: (page.getWidth() - size.width) / 2, y: page.getHeight() - size.height });

  const bytes = new Uint8Array(await pdf.save());
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `mock-receipt-${receipt.number.replace(/[^\p{L}\p{M}\p{N}_.-]+/gu, "-")}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
