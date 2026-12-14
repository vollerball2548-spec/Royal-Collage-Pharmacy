import { PDFDocument, PageSizes } from "pdf-lib";
import { afterEach, expect, it, vi } from "vitest";
import { downloadMockReceiptPdf } from "./mock-receipt-pdf";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "fonts");
});

it("downloads a valid A4 receipt PDF and releases its object URL", async () => {
  vi.useFakeTimers();
  Object.defineProperty(document, "fonts", { configurable: true, value: { ready: Promise.resolve() } });
  const context = {
    measureText: (text: string) => ({ width: text.length * 12 }),
    fillText: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAEElEQVR4AQEFAPr/AAAAAP8BBAEAeX5eMQAAAABJRU5ErkJggg==",
  );
  const createObjectURL = vi.fn<typeof URL.createObjectURL>().mockReturnValue("blob:mock-receipt");
  const revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = createObjectURL;
    static revokeObjectURL = revokeObjectURL;
  });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.download).toBe("mock-receipt-RC-2569-1.pdf");
  });

  const download = downloadMockReceiptPdf({
    number: "RC-2569-1",
    documentReference: "INV-1",
    payer: "ผู้เรียนทดสอบ",
    description: "ค่าลงทะเบียน",
    baseAmount: 1_000,
    lateFee: 500,
    amount: 1_500,
  });

  await vi.runAllTimersAsync();
  await download;
  expect(click).toHaveBeenCalledOnce();
  expect(context.fillText).toHaveBeenCalledWith(expect.stringContaining("เอกสารจำลอง"), expect.any(Number), expect.any(Number), expect.any(Number));
  for (const line of ["ค่าลงทะเบียน: 1,000.00 บาท", "ค่าปรับชำระล่าช้า: 500.00 บาท", "ยอดที่ชำระ: 1,500.00 บาท"]) {
    expect(context.fillText).toHaveBeenCalledWith(line, expect.any(Number), expect.any(Number), expect.any(Number));
  }
  const blob = createObjectURL.mock.calls[0][0];
  if (!(blob instanceof Blob)) throw new Error("Expected a PDF Blob");
  expect(blob.type).toBe("application/pdf");
  const pdf = await PDFDocument.load(await blob.arrayBuffer());
  expect(pdf.getPageCount()).toBe(1);
  expect(pdf.getPage(0).getSize()).toEqual({ width: PageSizes.A4[0], height: PageSizes.A4[1] });
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-receipt");
});
