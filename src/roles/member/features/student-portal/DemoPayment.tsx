"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/data/payments/adapter";
import { cardErrors, DEMO_DECLINED_CARD, DEMO_TEST_CARD, demoQrCells, formatCardNumber, formatExpiry, isDeclinedTestCard, type CardInput } from "@/data/payments/demo";
import { Icon } from "./StudentUI";

/** ช่องทางชำระเงินแบบเดโม่ (ไม่มีการตัดเงินจริง) — ข้อมูลบัตรอยู่ในหน้านี้เท่านั้น ไม่บันทึกและไม่ส่งต่อ */
export function DemoPayment({ amount, reference, payee, busy, onPay }: {
  amount: number;
  reference: string;
  payee?: string;
  busy: boolean;
  onPay: (method: PaymentMethod, options: { declined: boolean }) => Promise<void>;
}) {
  const [method, setMethod] = useState<PaymentMethod>("promptpay");
  const [card, setCard] = useState<CardInput>({ number: "", name: "", expiry: "", cvv: "" });
  const [touched, setTouched] = useState(false);
  const errors = cardErrors(card);
  const cardValid = Object.keys(errors).length === 0;
  const baht = amount.toLocaleString("th-TH");

  const submitCard = () => {
    setTouched(true);
    if (cardValid) void onPay("credit_card", { declined: isDeclinedTestCard(card.number) });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-border bg-surface-container-low/60 p-4">
        <div>
          <p className="text-xs text-muted-foreground">ยอดที่ต้องชำระ</p>
          <p className="text-3xl font-semibold tabular-nums">{baht} <span className="text-base font-normal">บาท</span></p>
        </div>
        <dl className="text-right text-xs text-muted-foreground">
          <div><dt className="inline">เลขอ้างอิง: </dt><dd className="inline font-medium text-foreground">{reference}</dd></div>
          {payee ? <div><dt className="inline">ผู้รับเงิน: </dt><dd className="inline font-medium text-foreground">{payee}</dd></div> : null}
        </dl>
      </div>

      <div role="tablist" aria-label="ช่องทางชำระเงิน" className="grid gap-2 sm:grid-cols-2">
        {([["promptpay", "qr_code_2", "พร้อมเพย์ (QR)", "สแกนด้วยแอปธนาคาร"], ["credit_card", "credit_card", "บัตรเครดิต / เดบิต", "Visa · Mastercard"]] as const).map(([value, icon, title, hint]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={method === value}
            onClick={() => setMethod(value)}
            className={cn("flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", method === value ? "border-primary bg-brand-soft/40" : "border-border hover:bg-surface-container-low")}
          >
            <Icon name={icon} className="text-2xl text-primary" />
            <span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-muted-foreground">{hint}</span></span>
          </button>
        ))}
      </div>

      {method === "promptpay" ? (
        <div role="tabpanel" className="flex flex-col items-center gap-4 rounded-2xl border border-border p-5 text-center sm:flex-row sm:text-left">
          <svg viewBox="0 0 23 23" className="size-44 shrink-0 rounded-xl border border-border bg-print-paper p-1 text-print-ink" role="img" aria-label={`QR พร้อมเพย์ตัวอย่าง ยอด ${baht} บาท`}>
            {demoQrCells(reference).flatMap((row, r) => row.map((filled, c) => (filled ? <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width="1" height="1" fill="currentColor" /> : null)))}
          </svg>
          <div className="space-y-2 text-sm">
            <p className="font-semibold">สแกน QR เพื่อชำระ {baht} บาท</p>
            <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>เปิดแอปธนาคาร แล้วเลือกสแกน QR</li>
              <li>ตรวจยอดเงินและผู้รับเงิน แล้วยืนยันการโอน</li>
              <li>กลับมาที่หน้านี้แล้วกด “ชำระแล้ว”</li>
            </ol>
            <p className="text-xs text-warning-on-soft">ระบบเดโม่: QR นี้เป็นภาพตัวอย่าง สแกนจ่ายไม่ได้ และไม่มีการตัดเงินจริง</p>
            <Button className="h-11 gap-2 rounded-xl" disabled={busy} onClick={() => void onPay("promptpay", { declined: false })}>
              {busy ? "กำลังตรวจสอบการชำระ…" : "ชำระแล้ว (จำลอง)"}
            </Button>
          </div>
        </div>
      ) : (
        <form role="tabpanel" noValidate className="grid gap-4 rounded-2xl border border-border p-5 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); submitCard(); }}>
          <CardField id="card-number" label="หมายเลขบัตร" error={touched ? errors.number : undefined} className="sm:col-span-2">
            <Input id="card-number" inputMode="numeric" autoComplete="off" placeholder={DEMO_TEST_CARD} value={card.number} onChange={(event) => setCard({ ...card, number: formatCardNumber(event.target.value) })} />
          </CardField>
          <CardField id="card-name" label="ชื่อบนบัตร" error={touched ? errors.name : undefined} className="sm:col-span-2">
            <Input id="card-name" autoComplete="off" value={card.name} onChange={(event) => setCard({ ...card, name: event.target.value.toUpperCase() })} />
          </CardField>
          <CardField id="card-expiry" label="วันหมดอายุ (ดด/ปป)" error={touched ? errors.expiry : undefined}>
            <Input id="card-expiry" inputMode="numeric" autoComplete="off" placeholder="12/28" value={card.expiry} onChange={(event) => setCard({ ...card, expiry: formatExpiry(event.target.value) })} />
          </CardField>
          <CardField id="card-cvv" label="CVV" error={touched ? errors.cvv : undefined}>
            <Input id="card-cvv" inputMode="numeric" autoComplete="off" type="password" maxLength={3} value={card.cvv} onChange={(event) => setCard({ ...card, cvv: event.target.value.replace(/\D/g, "").slice(0, 3) })} />
          </CardField>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            บัตรทดสอบ: ชำระสำเร็จ <span className="font-medium text-foreground">{DEMO_TEST_CARD}</span> · ธนาคารปฏิเสธ <span className="font-medium text-foreground">{DEMO_DECLINED_CARD}</span> · วันหมดอายุในอนาคต และ CVV 3 หลักใดก็ได้ — ระบบเดโม่ไม่เก็บข้อมูลบัตร
          </p>
          <Button type="submit" className="h-11 gap-2 rounded-xl sm:col-span-2" disabled={busy}>
            <Icon name="lock" className="text-base" /> {busy ? "กำลังชำระเงิน…" : `ชำระ ${baht} บาท (จำลอง)`}
          </Button>
        </form>
      )}
    </div>
  );
}

function CardField({ id, label, error, className, children }: { id: string; label: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children}
      {error ? <p className="text-xs text-danger" role="alert">{error}</p> : null}
    </div>
  );
}
