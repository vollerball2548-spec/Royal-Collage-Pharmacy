"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { mockReceiptDetails, receiptNotice, receiptTitle, type MockReceipt } from "../lib/mock-receipt";
import "./mock-receipt.css";

export function MockReceiptButton({ receipt }: { receipt: MockReceipt }) {
  const [isDownloading, setIsDownloading] = useState(false);

  async function download() {
    setIsDownloading(true);
    try {
      const { downloadMockReceiptPdf } = await import("../lib/mock-receipt-pdf");
      await downloadMockReceiptPdf(receipt);
    } catch {
      toast.error("ดาวน์โหลดใบเสร็จ PDF ไม่สำเร็จ");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="min-h-11 whitespace-normal">ดาวน์โหลดใบเสร็จ (E-Receipt)</Button>
      </DialogTrigger>
      <DialogContent data-mock-receipt className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="pr-9">
          <DialogTitle>{receiptTitle}</DialogTitle>
          <DialogDescription>{receiptNotice}</DialogDescription>
        </DialogHeader>
        <dl className="divide-y divide-border rounded-lg border border-border px-4">
          {mockReceiptDetails(receipt).map(({ label, value }) => (
            <div key={label} className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-[10rem_1fr]">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="wrap-anywhere font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter className="print:hidden">
          <Button variant="outline" onClick={() => window.print()}>พิมพ์ใบเสร็จ</Button>
          <Button disabled={isDownloading} onClick={() => void download()}>
            {isDownloading ? "กำลังดาวน์โหลด…" : "ดาวน์โหลด PDF"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
