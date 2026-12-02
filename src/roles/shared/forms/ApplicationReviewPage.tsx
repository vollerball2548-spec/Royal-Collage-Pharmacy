"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { browserNotificationAdapter } from "@/data/notifications/adapter";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { FileUploadField } from "@/roles/shared/components/forms/FileUploadField";
import { AttachmentLink } from "@/roles/shared/components/forms/AttachmentLink";
import { attachmentStorage } from "@/data/attachments/attachment-store";
import { EmptyState, WorkspaceHeader } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { templateForApplication } from "@/domain/applications/catalog";
import { notificationFor, registryQueue } from "@/domain/applications/follow-up";
import { applicationKindLabel, applicationStatusMeta, licenseStatusLabel, type Application, type ApplicationStatus } from "@/domain/applications/model";
import {
  actionLabel,
  approveEligibility,
  canActOn,
  certifyCompletion,
  endorseCompletionReport,
  submitCompletionReport,
  recordCouncilApproval,
  recordResult,
  reject,
  requestRevision,
  reviewDocument,
  reviseResult,
  setFee,
  verifyPayment,
} from "@/domain/applications/workflow";
import { isVisible } from "@/domain/forms/evaluate";
import type { FileValue } from "@/domain/forms/schema";
import { createAuditActorSnapshot, useAuditLog } from "@/roles/shared/features/audit";
import { inStaffScope } from "@/domain/applications/attachments";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { ApplicationHistory, ApplicationStatusBadge, ApplicationTimeline, DocumentChecklist } from "./ApplicationParts";
import { CompletionReportStatus } from "./CompletionReportStatus";
import { displayValue } from "./FormRenderer";
import { useApplicationActor, useApplications } from "./use-applications";
import { useMembershipRegistration } from "./use-membership-registration";

export type ReviewMode = "eligibility" | "results";

/** ตรวจใบสมัคร (วิทยาลัย/สถาบัน) แยกจากหน้าผลสอบ (ราชวิทยาลัย) — ไม่ปนการประกาศผลกับการตรวจเอกสาร */
const MODE_STATUSES: Readonly<Record<ReviewMode, readonly ApplicationStatus[]>> = {
  eligibility: ["payment_review", "under_review", "needs_revision", "awaiting_payment", "eligible", "rejected", "enrolled", "completed"],
  results: ["eligible", "passed", "failed", "approval_issued", "approval_denied", "awaiting_tuition", "membership_pending", "enrolled", "completed"],
};

/** เจ้าหน้าที่ราชวิทยาลัยเห็นทุกใบ; สถาบัน/วิทยาลัยเห็นเฉพาะใบที่อยู่ในขอบเขตองค์กรตน (ไม่รวมฉบับร่าง) */
const inScope = inStaffScope;

function toFile(file: { name: string; type: string; size: number } | undefined): FileValue | undefined {
  return file ? { name: file.name, type: file.type, size: file.size, uploadedAt: new Date().toISOString() } : undefined;
}

export function ApplicationReviewPage({ title, description, mode = "eligibility" }: { title: string; description: string; mode?: ReviewMode }) {
  const actor = useApplicationActor();
  const { session } = usePortalSession();
  const { appendEvent } = useAuditLog();
  const { applications, isReady, save } = useApplications();
  const [status, setStatus] = useState<ApplicationStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [announcement, setAnnouncement] = useState<{ no: string; file?: FileValue }>({ no: "" });
  const [council, setCouncil] = useState<{ meetingNo: string; announcementNo: string; letterNo: string; file?: FileValue }>({ meetingNo: "", announcementNo: "", letterNo: "" });

  const scoped = useMemo(() => applications.filter((item) => actor && inScope(item, actor.role, actor.organisationId) && MODE_STATUSES[mode].includes(item.status)), [actor, applications, mode]);
  const visible = scoped.filter((item) => status === "all" || item.status === status);
  const selected = visible.find((item) => item.id === selectedId);
  const queue = mode === "results" ? registryQueue(scoped) : [];

  const act = async (label: string, work: (application: Application) => Application) => {
    if (!selected || !actor || !session) return;
    try {
      const next = work(selected);
      const event = appendEvent({
        actor: createAuditActorSnapshot(session),
        action: "application.update",
        resource: { type: "application", id: selected.id, label: selected.offeringTitle, organisationId: session.organisation.id },
        before: { status: selected.status, examResult: selected.examResult?.decision ?? null },
        after: { status: next.status, examResult: next.examResult?.decision ?? null },
        reason: label,
        evidenceReference: `application:${selected.id}`,
      });
      if (!event) throw new Error("บันทึก Audit Log ไม่สำเร็จ จึงยังไม่บันทึกการเปลี่ยนแปลง");
      if (!(await save(next))) throw new Error("บันทึกไม่สำเร็จ");
      const message = notificationFor(selected, next);
      if (message) await browserNotificationAdapter().send(message).catch(() => toast.warning("บันทึกแล้ว แต่ส่งอีเมลแจ้งผู้สมัครไม่สำเร็จ"));
      setNote("");
      setAmount("");
      setAnnouncement({ no: "" });
      setCouncil({ meetingNo: "", announcementNo: "", letterNo: "" });
      toast.success(message ? `${label} · แจ้งผู้สมัครทางอีเมลแล้ว (ระบบจำลอง)` : label);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ดำเนินการไม่สำเร็จ");
    }
  };

  const approveRegistration = useMembershipRegistration(applications, save);

  const at = () => new Date().toISOString();
  const can = (action: Parameters<typeof canActOn>[2]) => Boolean(selected && actor && canActOn(actor, selected, action));
  const eligibility = mode === "eligibility";

  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <WorkspaceHeader eyebrow={eligibility ? "ตรวจเอกสาร / คุณสมบัติ" : "ผลสอบและหนังสืออนุมัติ"} title={title} description={description} />
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="application-status-filter" className="text-sm">สถานะ</label>
        <select id="application-status-filter" className="h-10 rounded-xl border border-input bg-background px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
          <option value="all">ทั้งหมด</option>
          {MODE_STATUSES[mode].map((item) => <option key={item} value={item}>{applicationStatusMeta[item].label}</option>)}
        </select>
      </div>

      {queue.length > 0 && (
        <section aria-label="ส่งต่อทะเบียนสมาชิก" className="rounded-2xl border border-border bg-card p-5">
          <p className="mb-3 font-semibold">ส่งต่อทะเบียนสมาชิก</p>
          <ul className="divide-y divide-border text-sm">
            {queue.map((item) => (
              <li key={item.applicationId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{item.applicantName} · {item.licenseNumber} <span className="text-xs text-muted-foreground">({item.reason})</span></span>
                <span className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand">{item.target === "ordinary" ? "สมาชิกสามัญ" : "สมาชิกวิสามัญ"}</Badge>
                  <Badge variant={item.status === "ready" ? "success" : "warning"}>{item.status === "ready" ? "ชำระแล้ว พร้อมขึ้นทะเบียน" : "รอผู้สมัครชำระค่าสมาชิก"}</Badge>
                  {actor?.role === "royal_college_staff" && (
                    <Button size="sm" disabled={item.status !== "ready"} title={item.status === "ready" ? undefined : "ผู้สมัครยังชำระค่าสมาชิกไม่ครบ"} onClick={() => void approveRegistration(item)}>
                      {item.target === "ordinary" ? "อนุมัติขึ้นทะเบียนสมาชิกสามัญ" : "อนุมัติขึ้นทะเบียนสมาชิกวิสามัญ"}
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <section aria-label="รายการใบสมัคร" className="rounded-2xl border border-border bg-card">
          {!isReady ? <p role="status" className="p-5 text-sm text-muted-foreground">กำลังโหลด…</p> : visible.length === 0 ? (
            <div className="p-5"><EmptyState title="ยังไม่มีใบสมัคร" description={eligibility ? "ใบสมัครที่ส่งแล้วในขอบเขตของคุณจะแสดงที่นี่" : "ใบสมัครที่มีสิทธิ์สอบแล้วจะแสดงที่นี่"} /></div>
          ) : (
            <ul className="divide-y divide-border">
              {visible.map((item) => (
                <li key={item.id}>
                  <button type="button" aria-pressed={item.id === selectedId} onClick={() => { setSelectedId(item.id); setNote(""); setAmount(""); setAnnouncement({ no: "" }); }} className="flex w-full flex-col gap-1 p-4 text-left hover:bg-surface-container-low aria-pressed:bg-brand-soft/40">
                    <span className="font-mono text-xs text-primary">{item.id}</span>
                    <span className="font-medium">{item.applicantName}</span>
                    <span className="text-xs text-muted-foreground">{applicationKindLabel[item.kind]} · {item.offeringTitle}</span>
                    <span><ApplicationStatusBadge status={item.status} /></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {selected ? (
          <section aria-label="รายละเอียดใบสมัคร" className="space-y-5 rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-primary">{selected.id}</p>
                <h2 className="text-lg font-semibold">{selected.applicantName} · {selected.licenseNumber}</h2>
                <p className="text-sm text-muted-foreground">
                  {[selected.offeringTitle, selected.subject ? `${selected.subject.code} ${selected.subject.titleTh}` : null, selected.institutionName ? `${selected.institutionCode ?? ""} ${selected.institutionName}`.trim() : null, selected.roundLabel].filter(Boolean).join(" · ")}
                </p>
                <p className="text-xs text-muted-foreground">
                  ใบอนุญาต (ทะเบียนสภาฯ): {selected.councilVerification
                    ? `${selected.councilVerification.status === "verified" ? "ตรวจแล้ว" : "ยังไม่ยืนยัน"} · ${licenseStatusLabel[selected.councilVerification.licenseStatus]}${selected.councilVerification.suspended ? " · ถูกพักใช้" : ""} · ตรวจเมื่อ ${selected.councilVerification.checkedAt.slice(0, 10)} (${selected.councilVerification.source})`
                    : "ไม่มีผลตรวจ (ใบสมัครรุ่นเก่า)"}
                </p>
              </div>
              <Button asChild variant="outline" size="sm"><Link href={`/print/application/${selected.id}`}>พิมพ์ใบสมัคร</Link></Button>
            </div>
            <ApplicationTimeline application={selected} />

            <details className="rounded-xl border border-border p-4" open={eligibility && selected.kind === "approval_exam"}>
              <summary className="cursor-pointer text-sm font-medium">ข้อมูลในใบสมัคร (snapshot ณ วันยื่น)</summary>
              {templateForApplication(selected).steps.map((step) => (
                <div key={step.id} className="mt-3">
                  <p className="text-sm font-semibold">{step.title}</p>
                  <dl className="mt-1 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                    {step.fields.filter((field) => field.type !== "file" && isVisible(field, selected.answers, selected.context)).map((field) => (
                      <div key={field.id} className={field.type === "qualifications" ? "sm:col-span-2" : undefined}>
                        <dt className="text-xs text-muted-foreground">{field.label}</dt>
                        <dd className="whitespace-pre-line">{displayValue(field, selected.answers[field.id])}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </details>

            {eligibility ? (
              <div>
                <p className="mb-2 text-sm font-semibold">ตรวจเอกสารและหลักฐานคุณสมบัติ</p>
                <DocumentChecklist application={selected}>
                  {(documentId) => can("review_document") ? (
                    <span className="flex flex-wrap gap-1">
                      <Button size="sm" variant="outline" onClick={() => void act("ตรวจเอกสาร: ผ่าน", (app) => reviewDocument(app, documentId, "approved", actor!, at()))}>ผ่าน</Button>
                      <Button size="sm" variant="outline" onClick={() => void act("ตรวจเอกสาร: ขอแก้ไข", (app) => reviewDocument(app, documentId, "needs_revision", actor!, at(), note))}>ขอแก้ไข</Button>
                      <Button size="sm" variant="outline" onClick={() => void act("ตรวจเอกสาร: ไม่ผ่าน", (app) => reviewDocument(app, documentId, "rejected", actor!, at(), note))}>ไม่ผ่าน</Button>
                    </span>
                  ) : null}
                </DocumentChecklist>
              </div>
            ) : null}

            <div className="space-y-3 rounded-xl border border-border p-4">
              <p className="text-sm font-semibold">ดำเนินการ</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="review-note" className="text-xs font-medium">หมายเหตุ / เหตุผล</label>
                  <Input id="review-note" value={note} onChange={(event) => setNote(event.target.value)} />
                </div>
                {can("set_fee") && (
                  <div className="space-y-1.5">
                    <label htmlFor="review-amount" className="text-xs font-medium">ยอดค่าธรรมเนียม (บาท)</label>
                    <Input id="review-amount" type="number" min={0} value={amount} onChange={(event) => setAmount(event.target.value)} />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {can("set_fee") && <Button size="sm" variant="outline" disabled={amount === ""} onClick={() => void act(actionLabel.set_fee, (app) => setFee(app, app.status === "passed" ? "tuition" : "application", Number(amount), actor!, at()))}>{selected.status === "passed" ? "กำหนดค่าลงทะเบียน" : "กำหนดค่าสมัคร"}</Button>}
                {eligibility && can("request_revision") && <Button size="sm" variant="outline" onClick={() => void act(actionLabel.request_revision, (app) => requestRevision(app, actor!, at(), note))}>{actionLabel.request_revision}</Button>}
                {eligibility && can("approve_eligibility") && <Button size="sm" onClick={() => void act(actionLabel.approve_eligibility, (app) => approveEligibility(app, actor!, at()))}>อนุมัติสิทธิ์สอบ</Button>}
                {eligibility && can("reject") && <Button size="sm" variant="outline" onClick={() => void act(actionLabel.reject, (app) => reject(app, actor!, at(), note))}>{actionLabel.reject}</Button>}
                {!eligibility && can("record_result") && <Button size="sm" onClick={() => void act("บันทึกผลสอบ: ผ่าน", (app) => recordResult(app, "passed", actor!, at(), note || undefined))}>บันทึกผลสอบ: ผ่าน</Button>}
                {!eligibility && can("record_result") && <Button size="sm" variant="outline" onClick={() => void act("บันทึกผลสอบ: ไม่ผ่าน", (app) => recordResult(app, "failed", actor!, at(), note || undefined))}>บันทึกผลสอบ: ไม่ผ่าน</Button>}
                {!eligibility && can("revise_result") && <Button size="sm" variant="outline" onClick={() => void act(`แก้ไขผลสอบเป็น ${selected.status === "passed" ? "ไม่ผ่าน" : "ผ่าน"}`, (app) => reviseResult(app, app.status === "passed" ? "failed" : "passed", actor!, at(), note))}>แก้ไขผลสอบเป็น “{selected.status === "passed" ? "ไม่ผ่าน" : "ผ่าน"}” (ระบุเหตุผล)</Button>}
                {can("verify_payment") && <Button size="sm" onClick={() => void act(actionLabel.verify_payment, (app) => verifyPayment(app, actor!, at()))}>{actionLabel.verify_payment}</Button>}
                {can("submit_report") && <Button size="sm" onClick={() => void act(actionLabel.submit_report, (app) => submitCompletionReport(app, actor!, at(), note || undefined))}>{actionLabel.submit_report}</Button>}
                {can("endorse_report") && <Button size="sm" onClick={() => void act(actionLabel.endorse_report, (app) => endorseCompletionReport(app, actor!, at(), note || undefined))}>{actionLabel.endorse_report}</Button>}
              </div>
              {eligibility && selected.status === "eligible" ? <p className="text-xs text-muted-foreground">อนุมัติสิทธิ์สอบแล้ว — การบันทึกผลสอบอยู่ที่เมนู “ผลสอบและหนังสืออนุมัติ” ของเจ้าหน้าที่ราชวิทยาลัย</p> : null}
            </div>

            {selected.status === "enrolled" || selected.status === "completed" ? <CompletionReportStatus application={selected} /> : null}

            {can("certify_completion") && (
              <div className="space-y-3 rounded-xl border border-primary/40 bg-brand-soft/20 p-4">
                <p className="text-sm font-semibold">{actionLabel.certify_completion} (ราชวิทยาลัยฯ)</p>
                <div className="max-w-sm space-y-1.5"><label htmlFor="completion-announcement" className="text-xs font-medium">เลขที่ประกาศรับรองรายชื่อ *</label><Input id="completion-announcement" value={announcement.no} onChange={(event) => setAnnouncement({ ...announcement, no: event.target.value })} /></div>
                <FileUploadField
                  compact
                  label="ไฟล์ประกาศรับรองรายชื่อ (PDF)"
                  required
                  acceptedTypes={["application/pdf"]}
                  value={announcement.file ? { name: announcement.file.name, type: announcement.file.type, size: announcement.file.size, lastModified: 0 } : undefined}
                  onChange={(file) => setAnnouncement((current) => ({ ...current, file: toFile(file) }))}
                  onFile={(raw) => {
                    void attachmentStorage.put(raw).then((ref) => setAnnouncement((current) => current.file?.name === raw.name ? { ...current, file: { ...current.file, ref } } : current))
                      .catch((problem) => toast.error(problem instanceof Error ? problem.message : "เก็บไฟล์ไม่สำเร็จ"));
                  }}
                />
                <Button size="sm" onClick={() => void act(actionLabel.certify_completion, (app) => certifyCompletion(app, { announcementNo: announcement.no, announcementFile: announcement.file }, actor!, at()))}>{actionLabel.certify_completion}</Button>
              </div>
            )}

            {!eligibility && can("issue_approval") && (
              <div className="space-y-3 rounded-xl border border-primary/40 bg-brand-soft/20 p-4">
                <p className="text-sm font-semibold">ผลอนุมัติหนังสืออนุมัติ (มติสภาเภสัชกรรม)</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5"><label htmlFor="council-meeting" className="text-xs font-medium">การประชุมครั้งที่ / เลขที่ประชุม *</label><Input id="council-meeting" value={council.meetingNo} onChange={(event) => setCouncil({ ...council, meetingNo: event.target.value })} /></div>
                  <div className="space-y-1.5"><label htmlFor="council-announcement" className="text-xs font-medium">เลขที่ประกาศสภาฯ *</label><Input id="council-announcement" value={council.announcementNo} onChange={(event) => setCouncil({ ...council, announcementNo: event.target.value })} /></div>
                  <div className="space-y-1.5"><label htmlFor="council-letter" className="text-xs font-medium">เลขที่หนังสืออนุมัติ (ถ้ามี)</label><Input id="council-letter" value={council.letterNo} onChange={(event) => setCouncil({ ...council, letterNo: event.target.value })} /></div>
                </div>
                <FileUploadField
                  compact
                  label="ไฟล์ประกาศสภาฯ (PDF)"
                  required
                  acceptedTypes={["application/pdf"]}
                  value={council.file ? { name: council.file.name, type: council.file.type, size: council.file.size, lastModified: 0 } : undefined}
                  onChange={(file) => setCouncil({ ...council, file: toFile(file) })}
                  onFile={(raw) => {
                    // เก็บ PDF ประกาศสภาฯ จริงใน Attachment Adapter แล้วผูก ref กับไฟล์ที่เลือกไว้
                    void attachmentStorage.put(raw).then((ref) => setCouncil((current) => current.file?.name === raw.name ? { ...current, file: { ...current.file, ref } } : current))
                      .catch((problem) => toast.error(problem instanceof Error ? problem.message : "เก็บไฟล์ไม่สำเร็จ"));
                  }}
                />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => void act("สภาฯ อนุมัติหนังสืออนุมัติ", (app) => recordCouncilApproval(app, { decision: "approved", meetingNo: council.meetingNo, announcementNo: council.announcementNo, letterNo: council.letterNo, announcementFile: council.file }, actor!, at()))}>บันทึก: อนุมัติ</Button>
                  <Button size="sm" variant="outline" onClick={() => void act("สภาฯ ไม่อนุมัติหนังสืออนุมัติ", (app) => recordCouncilApproval(app, { decision: "not_approved", meetingNo: council.meetingNo, announcementNo: council.announcementNo, letterNo: council.letterNo, announcementFile: council.file }, actor!, at()))}>บันทึก: ไม่อนุมัติ</Button>
                </div>
              </div>
            )}

            {selected.councilApproval ? (
              <p className="rounded-xl border border-border p-3 text-sm">
                มติสภาฯ: <strong>{selected.councilApproval.decision === "approved" ? "อนุมัติ" : "ไม่อนุมัติ"}</strong> · การประชุม {selected.councilApproval.meetingNo} · ประกาศ {selected.councilApproval.announcementNo}
              </p>
            ) : null}
            {selected.councilApproval?.announcementFile ? (
              <p className="-mt-2 px-3 text-sm">ประกาศสภาฯ: <AttachmentLink file={selected.councilApproval.announcementFile} application={selected} /></p>
            ) : null}

            <div><p className="mb-2 text-sm font-semibold">ประวัติการแก้ไขและการดำเนินการ</p><ApplicationHistory application={selected} /></div>
          </section>
        ) : (
          <section className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">เลือกใบสมัครจากรายการเพื่อตรวจ</section>
        )}
      </div>
    </PageShell>
  );
}
