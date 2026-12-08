"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { OrganizationLogo } from "@/roles/shared/components/brand/OrganizationLogo";
import { PrintProvenance } from "@/roles/shared/components/print/PrintProvenance";
import { templateForApplication } from "@/domain/applications/catalog";
import { canViewApplicationFiles } from "@/domain/applications/attachments";
import { applicationKindLabel, applicationStatusMeta, documentReviewMeta, paymentPurposeLabel } from "@/domain/applications/model";
import { isSignatureValue, isVisible, repeaterRows } from "@/domain/forms/evaluate";
import type { FieldDef, FieldValue } from "@/domain/forms/schema";
import type { Application } from "@/domain/applications/model";
import { usePresidentAccess } from "@/roles/president/president-access";
import { displayValue, fieldWidth } from "./FormRenderer";
import { useApplicationActor, useApplications } from "./use-applications";

const printWidth = { quarter: "col-span-3", third: "col-span-4", half: "col-span-6", full: "col-span-12" } as const;

function ApplicationPdfActions({ application, article }: { application: Application; article: React.RefObject<HTMLElement | null> }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const filename = `${application.id.replace(/[^\p{L}\p{N}_-]/gu, "-")}-application.pdf`;
  const generate = async (download: boolean) => {
    if (!article.current) return;
    setBusy(true);
    setError("");
    try {
      const { buildMergedApplicationPdf } = await import("./merged-application-pdf");
      const bytes = await buildMergedApplicationPdf(article.current, application);
      const pdfUrl = URL.createObjectURL(new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }));
      setUrl(pdfUrl);
      if (download) {
        const link = document.createElement("a");
        link.href = pdfUrl;
        link.download = filename;
        document.body.append(link);
        link.click();
        link.remove();
      }
    } catch (cause) {
      setError(cause instanceof Error && cause.message.startsWith("รวมไฟล์ «") ? cause.message : "สร้าง PDF ไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="w-full max-w-5xl space-y-3 px-4 print:hidden" aria-label="PDF ใบสมัครรวมเอกสารแนบ">
      <div className="flex flex-wrap justify-center gap-2">
        {!url ? <Button variant="outline" disabled={busy} onClick={() => void generate(false)}>ดูตัวอย่าง PDF รวมเอกสารแนบ</Button> : null}
        {url ? <Button asChild><a href={url} download={filename}>ดาวน์โหลด PDF รวมเอกสารแนบ</a></Button>
          : <Button disabled={busy} onClick={() => void generate(true)}>ดาวน์โหลด PDF รวมเอกสารแนบ</Button>}
      </div>
      {busy ? <p role="status" className="text-center text-sm">กำลังรวมใบสมัครและไฟล์แนบ…</p> : null}
      {error ? <p role="alert" className="text-center text-sm text-danger">{error}</p> : null}
      {url ? <iframe title="ตัวอย่าง PDF ใบสมัครรวมเอกสารแนบ" src={url} className="h-[75vh] w-full rounded-xl border border-border" /> : null}
    </section>
  );
}

function RepeaterTable({ field, value }: { field: Extract<FieldDef, { type: "repeater" }>; value: FieldValue }) {
  const rows = repeaterRows(field, value);
  return (
    <table className="mt-1 w-full border-collapse text-[12px]">
      <thead>
        <tr>{field.fields.map((child) => <th key={child.id} className="border border-print-border px-2 py-1 text-left font-semibold">{child.label}</th>)}</tr>
      </thead>
      <tbody>
        {rows.length === 0 ? <tr><td colSpan={field.fields.length} className="border border-print-border px-2 py-1">—</td></tr> : rows.map((row, index) => (
          <tr key={index}>{field.fields.map((child) => <td key={child.id} className="border border-print-border px-2 py-1">{displayValue(child, row[child.id] as FieldValue)}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

export function ApplicationPrintPage({ id }: { id: string }) {
  const { assignment } = usePresidentAccess();
  const actor = useApplicationActor(assignment);
  const { applications, isReady } = useApplications();
  const article = useRef<HTMLElement>(null);
  const application = applications.find((item) => item.id === id);
  if (!isReady) return <p role="status" className="p-10 text-center text-sm">กำลังโหลด…</p>;
  if (!application || !actor || !canViewApplicationFiles(actor, application)) {
    return <p className="p-10 text-center text-sm">ไม่พบใบสมัคร หรือไม่มีสิทธิ์เปิดดู</p>;
  }
  const template = templateForApplication(application);
  const signature = application.answers.declaration;
  const photo = application.documents.find((document) => document.documentId === "photo")?.file;

  return (
    <div className="portal-print-root flex min-h-screen flex-col items-center gap-4 bg-print-canvas py-10 print:bg-print-paper print:py-0">
      {actor.role === "student"
        ? <ApplicationPdfActions key={`${id}-${application.updatedAt}`} application={application} article={article} />
        : <button type="button" onClick={() => window.print()} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground print:hidden">พิมพ์ / บันทึกเป็น PDF</button>}
      <article ref={article} className="relative w-[210mm] bg-print-paper px-[18mm] pb-[30mm] pt-[18mm] text-[13px] leading-relaxed text-print-ink shadow-lg print:min-h-[297mm] print:shadow-none">
        <header className="relative mb-6 border-b-2 border-print-ink pb-5 text-center">
          <OrganizationLogo variant="full" className="absolute left-0 top-0 h-[26mm] w-[20mm] object-contain" />
          <div className="absolute right-0 top-0 flex h-[36mm] w-[27mm] items-center justify-center border border-print-border text-[10px] text-print-subtle">
            {photo?.dataUrl ? <img src={photo.dataUrl} alt="รูปถ่ายผู้สมัคร" className="size-full object-cover" /> : photo ? "แนบรูปถ่ายแล้ว" : "รูปถ่าย 1 × 1.5 นิ้ว"}
          </div>
          {template.paperTitle.map((line, index) => <p key={line} className={index === 0 ? "text-lg font-bold" : "font-semibold text-print-label"}>{line}</p>)}
          <p className="mt-2 text-[11px] text-print-subtle">เลขที่ใบสมัคร {application.id} · {applicationKindLabel[application.kind]} · สถานะ {applicationStatusMeta[application.status].label}</p>
        </header>

        <section className="mb-4">
          <p className="font-semibold">หลักสูตรที่สมัคร</p>
          <p>
            {application.offeringTitle}
            {application.subject ? ` · รายวิชา ${application.subject.code || "รอกำหนดรหัส"} ${application.subject.titleTh}` : ""}
            {application.institutionName ? ` · ${application.kind === "study" && application.context.track === "cpe" ? "หน่วยงานที่รับผิดชอบ" : "สถาบันฝึกอบรม"} ${application.institutionCode ? `${application.institutionCode} ` : ""}${application.institutionName}` : ""}
            {application.roundLabel ? ` · ${application.roundLabel}` : ""}
          </p>
        </section>

        {/* ขั้นที่มีแต่ไฟล์/ลายเซ็นแสดงในตารางเอกสารและช่องลงชื่อด้านล่างแล้ว — ไม่พิมพ์หัวข้อว่าง */}
        {template.steps.filter((step) => step.fields.some((field) => isVisible(field, application.answers, application.context) && field.type !== "file" && field.type !== "signature")).map((step, index) => (
          <section key={step.id} className="mb-4 break-inside-avoid">
            <p className="mb-1 font-semibold">{index + 1}. {step.title}</p>
            {[undefined, ...(step.groups ?? [])].map((group) => {
              const fields = step.fields.filter((field) => (group ? field.group === group.id : !step.groups?.some((item) => item.id === field.group)) &&
                isVisible(field, application.answers, application.context) && field.type !== "file" && field.type !== "signature");
              if (fields.length === 0) return null;
              return (
                <div key={group?.id ?? "ungrouped"} className="mb-2">
                  {group ? <p className="mb-0.5 font-medium underline">{group.title}</p> : null}
                  <div className="grid grid-cols-12 gap-x-4 gap-y-1">
                    {fields.map((field) => (
                      <div key={field.id} className={printWidth[fieldWidth(field)]}>
                        <span className="text-print-label">{field.label}: </span>
                        {field.type === "repeater" ? <RepeaterTable field={field} value={application.answers[field.id]} />
                          : field.type === "qualifications" ? <p className="whitespace-pre-line">{displayValue(field, application.answers[field.id])}</p>
                          : <span className="border-b border-dotted border-print-border">{displayValue(field, application.answers[field.id])}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        ))}

        <section className="mb-4 break-inside-avoid">
          <p className="mb-1 font-semibold">รายการเอกสารหลักฐานแนบประกอบการสมัคร</p>
          <table className="w-full border-collapse text-[12px]">
            <thead><tr><th className="border border-print-border px-2 py-1">ลำดับ</th><th className="border border-print-border px-2 py-1 text-left">รายการเอกสาร</th><th className="border border-print-border px-2 py-1">ตรวจสอบ</th></tr></thead>
            <tbody>
              {application.documents.map((document, index) => (
                <tr key={document.documentId}>
                  <td className="border border-print-border px-2 py-1 text-center">{index + 1}</td>
                  <td className="border border-print-border px-2 py-1">{document.label}{document.file ? ` (แนบ: ${document.file.name})` : ""}</td>
                  <td className="border border-print-border px-2 py-1 text-center">{documentReviewMeta[document.status].label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {application.payments.some((payment) => payment.status === "paid") ? (
          <section className="mb-4 break-inside-avoid">
            <p className="mb-1 font-semibold">หลักฐานการชำระเงิน</p>
            <table className="w-full border-collapse text-[12px]">
              <thead><tr><th className="border border-print-border px-2 py-1 text-left">รายการ</th><th className="border border-print-border px-2 py-1">วันที่ชำระ</th><th className="border border-print-border px-2 py-1">เลขอ้างอิง</th><th className="border border-print-border px-2 py-1 text-right">จำนวนเงิน (บาท)</th></tr></thead>
              <tbody>
                {application.payments.filter((payment) => payment.status === "paid").map((payment) => (
                  <tr key={payment.chargeId}>
                    <td className="border border-print-border px-2 py-1">{paymentPurposeLabel[payment.purpose]}</td>
                    <td className="border border-print-border px-2 py-1 text-center">{new Date(payment.processedAt).toLocaleDateString("th-TH", { dateStyle: "long" })}</td>
                    <td className="border border-print-border px-2 py-1 text-center font-mono">{payment.reference}</td>
                    <td className="border border-print-border px-2 py-1 text-right tabular-nums">{payment.amount.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}

        <section className="break-inside-avoid">
          {template.steps.flatMap((step) => step.fields).filter((field) => field.type === "signature").map((field) => (
            <p key={field.id} className="indent-8">{field.type === "signature" ? field.statement : null}</p>
          ))}
          <div className="mt-10 flex flex-col items-end text-right">
            {isSignatureValue(signature) && signature.image ? <img src={signature.image} alt="ลายมือชื่อผู้สมัคร" className="h-[18mm] object-contain" /> : null}
            <p>(ลงชื่อ) {isSignatureValue(signature) && signature.accepted ? signature.signedName : "........................................"} ผู้สมัคร</p>
            <p>วันที่ {isSignatureValue(signature) && signature.accepted ? new Date(signature.signedAt).toLocaleDateString("th-TH", { dateStyle: "long" }) : "...... / ...... / ......"}</p>
            <p className="text-[11px] text-print-subtle">ลงลายมือชื่ออิเล็กทรอนิกส์ผ่านระบบ</p>
          </div>
        </section>
        <PrintProvenance documentTitle={template.title} />
      </article>
    </div>
  );
}
