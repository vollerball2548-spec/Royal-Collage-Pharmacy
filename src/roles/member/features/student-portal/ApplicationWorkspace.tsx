"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { paymentAdapter, type PaymentMethod } from "@/data/payments/adapter";
import { templateForApplication } from "@/domain/applications/catalog";
import { applicationKindLabel, paymentPurposeLabel, type Application } from "@/domain/applications/model";
import {
  amountDue,
  canActOn,
  enroll,
  paidTerms,
  recordPayment,
  registrationPaid,
  registryTargetOf,
  resubmit,
  saveDraft,
  submitApplication,
} from "@/domain/applications/workflow";
import { validateStep } from "@/domain/forms/evaluate";
import { applyAnswerChange, lockedFieldIds } from "@/domain/forms/prefill";
import type { FieldValue, FormAnswers, FormError } from "@/domain/forms/schema";
import { payeeFor } from "@/domain/training/guide";
import { trainingPlanFor } from "@/domain/training/plan";
import { AttachmentLink } from "@/roles/shared/components/forms/AttachmentLink";
import { CompletionReportStatus } from "@/roles/shared/forms/CompletionReportStatus";
import { DemoPayment } from "./DemoPayment";
import { ApplySteps } from "./SearchPicker";
import { effectiveMembershipStatus, membershipStatusLabel } from "@/roles/shared/features/membership/model";
import { TrainingRecord } from "@/roles/shared/forms/TrainingRecord";
import { FormRenderer } from "@/roles/shared/forms/FormRenderer";
import { cancelApplication, releaseRemovedFiles } from "@/roles/shared/forms/application-files";
import { createAuditActorSnapshot, useAuditLog } from "@/roles/shared/features/audit";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { useApplicationActor, useApplications, useMembership } from "@/roles/shared/forms/use-applications";
import { useUnsavedChangesGuard } from "@/roles/shared/forms/use-unsaved-changes";
import { Icon, NavButton, Panel, SectionTitle, StudentHeader, StudentPage } from "./StudentUI";

/** ขั้นตอนการสมัคร 1–2–3 ของผู้สมัคร — undefined เมื่อพ้นขั้นสมัครแล้ว */
function applySteps(application: Application): 2 | 3 | 4 | undefined {
  if (application.status === "draft" || application.status === "needs_revision") return 2;
  if (application.status === "awaiting_payment") return 3;
  if (["payment_review", "under_review", "president_review", "president_approved"].includes(application.status)) return 4;
  return undefined;
}

export default function ApplicationWorkspace({ id }: { id: string }) {
  const actor = useApplicationActor();
  const { session } = usePortalSession();
  const { appendEvent } = useAuditLog();
  const { applications, isReady, save: saveApplication } = useApplications();
  const application = applications.find((item) => item.id === id);
  // บันทึกสำเร็จแล้วจึงลบไฟล์จริงที่ผู้สมัครนำออกจากฉบับร่าง (ตรวจสิทธิ์ + Audit Log)
  const save = async (next: Application) => {
    const ok = await saveApplication(next);
    if (ok && application && actor && session) await releaseRemovedFiles(actor, createAuditActorSnapshot(session), application, next, appendEvent);
    return ok;
  };
  if (!isReady || !actor) return <StudentPage><Panel><p role="status" className="text-sm text-muted-foreground">กำลังโหลดใบสมัคร…</p></Panel></StudentPage>;
  if (!application || application.applicantId !== actor.userId) {
    return <StudentPage><Panel><p className="text-sm">ไม่พบใบสมัครนี้ หรือไม่ใช่ใบสมัครของคุณ</p><div className="mt-4"><NavButton href="/member/applications" outline>ใบสมัครของฉัน</NavButton></div></Panel></StudentPage>;
  }
  // รีเซ็ตฟอร์มเมื่อสถานะเปลี่ยน (ส่ง/ชำระ/ขอแก้ไข) — ไม่ผูกกับ updatedAt เพราะการบันทึกร่างจะทำให้เด้งกลับขั้นแรก
  return <Workspace key={`${application.id}-${application.status}`} application={application} save={save} actor={actor} />;
}

function Workspace({ application, save, actor }: {
  application: Application;
  save: (application: Application) => Promise<boolean>;
  actor: NonNullable<ReturnType<typeof useApplicationActor>>;
}) {
  const template = useMemo(() => templateForApplication(application), [application]);
  const locked = useMemo(() => lockedFieldIds(template), [template]);
  const membership = useMembership(actor.userId);
  const editing = application.status === "draft" || application.status === "needs_revision";
  const steps = application.status === "needs_revision" ? template.steps.filter((step) => step.fields.some((field) => field.type === "file" || field.type === "qualifications")) : template.steps;
  // ใบสมัครที่สร้างก่อนมีช่อง "สาขาวิชา" ใช้ชื่อหลักสูตรของใบสมัครแทน
  const [answers, setAnswers] = useState<FormAnswers>(() => (
    application.kind === "approval_exam" && !application.answers.program ? { ...application.answers, program: application.offeringTitle } : application.answers
  ));
  const [stepIndex, setStepIndex] = useState(0);
  const [errors, setErrors] = useState<FormError[]>([]);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState("");
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const due = amountDue(application);
  const plan = trainingPlanFor(application);
  const registryTarget = registryTargetOf(application);
  const canPay = canActOn(actor, application, "pay");

  const persist = async (next: Application, message: string) => {
    if (await save(next)) toast.success(message);
    else toast.error("บันทึกไม่สำเร็จ");
  };

  const run = async (work: () => Promise<void> | void) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ดำเนินการไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  const change = (fieldId: string, value: FieldValue) => {
    setAnswers((current) => applyAnswerChange(template, current, fieldId, value));
    setErrors([]);
  };

  // ยังมีข้อมูลที่กรอกแต่ยังไม่ได้บันทึกลงใบสมัคร
  const dirty = useMemo(() => editing && JSON.stringify(answers) !== JSON.stringify(application.answers), [editing, answers, application.answers]);

  useUnsavedChangesGuard(dirty);

  const goNext = () => run(async () => {
    const stepErrors = validateStep(template, step.id, answers, application.context);
    setErrors(stepErrors);
    if (stepErrors.length > 0) return;
    // บันทึกร่างอัตโนมัติเมื่อผ่านขั้น — กันข้อมูลหายเมื่อรีเฟรชหรือออกจากหน้า (ใบที่ส่งแก้ไขบันทึกร่างไม่ได้ตาม workflow)
    if (dirty && application.status === "draft" && !(await save(saveDraft(application, template, answers, actor, new Date().toISOString())))) {
      toast.error("บันทึกร่างไม่สำเร็จ");
      return;
    }
    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
  });

  const saveAsDraft = () => run(() => persist(saveDraft(application, template, answers, actor, new Date().toISOString()), "บันทึกร่างแล้ว กลับมากรอกต่อได้ภายหลัง"));

  const submit = () => run(async () => {
    const at = new Date().toISOString();
    if (application.status === "needs_revision") {
      await persist(resubmit(application, template, answers, actor, at, reply), "ส่งคำชี้แจงและเอกสารแก้ไขแล้ว");
      return;
    }
    const drafted = saveDraft(application, template, answers, actor, at);
    // ที่นั่งนับเฉพาะเมื่อรอบกำหนดจำนวนไว้ (ดู ApplyWizard) — ตรวจซ้ำตอนส่งไม่ได้เพราะยังไม่มีจำนวนที่นั่งจริง
    await persist(submitApplication(drafted, template, actor, at), "ส่งใบสมัครแล้ว");
  });

  // เลขอ้างอิงต่อครั้งที่ชำระ — ครั้งแรกใช้เลขหลัก ครั้งต่อไป (หลังชำระไม่สำเร็จ) ต่อท้ายด้วยลำดับ
  const attempts = due ? application.payments.filter((payment) => payment.purpose === due.purpose).length : 0;
  const reference = due ? `${application.id}-${due.purpose}${attempts ? `-${attempts + 1}` : ""}`.toUpperCase() : "";

  const pay = (method: PaymentMethod, options: { declined: boolean }) => run(async () => {
    if (!due || due.amount === undefined) return;
    const result = await paymentAdapter.charge({ reference, amount: due.amount, description: paymentPurposeLabel[due.purpose], method, simulateDecline: options.declined });
    // ค่าสมาชิกวิสามัญ/สามัญ: บันทึกเฉพาะการชำระ — ทะเบียนสมาชิกเปลี่ยนเมื่อเจ้าหน้าที่ราชวิทยาลัยอนุมัติขึ้นทะเบียน
    await persist(recordPayment(application, { ...result, reference, amount: due.amount }, actor, { hasActiveMembership: membership.isActive }), result.status === "paid" ? application.status === "enrolled" ? "ชำระค่าลงทะเบียนประจำภาคแล้ว (ระบบจำลอง)" : "ชำระเงินสำเร็จ — รอระบบตรวจสอบไม่เกิน 7 วัน (ระบบจำลอง)" : "การชำระเงินไม่สำเร็จ — ธนาคารปฏิเสธรายการ ลองใหม่อีกครั้งหรือเปลี่ยนช่องทาง");
  });

  return (
    <StudentPage>
      <StudentHeader
        eyebrow={applicationKindLabel[application.kind]}
        title={application.offeringTitle}
        description={[
          application.subject ? `${application.subject.code || "รอกำหนดรหัส"} ${application.subject.titleTh}` : null,
          application.institutionName ? `${application.institutionCode ? `${application.institutionCode} · ` : ""}${application.institutionName}` : null,
          application.roundLabel,
          `เลขที่ใบสมัคร ${application.id}`,
        ].filter(Boolean).join(" · ")}
        action={canActOn(actor, application, "cancel") ? (
          <Button variant="destructive" disabled={busy} data-student-no-print onClick={() => void run(() => persist(cancelApplication(application, actor), "ยกเลิกใบสมัครแล้ว"))}>
            <Icon name="cancel" className="text-base" /> ยกเลิกใบสมัคร
          </Button>
        ) : undefined}
      />
      {applySteps(application) ? <ApplySteps current={applySteps(application)!} /> : null}

      {application.status === "payment_review" || (application.status === "under_review" && !application.history.some((entry) => entry.action === "resubmit")) ? (
        <Panel className="flex items-center gap-3 border-info-border bg-info-soft text-info-on-soft">
          <Icon name="hourglass_top" className="text-2xl" />
          <p className="font-semibold">ชำระเงินเรียบร้อยแล้ว — รอระบบตรวจสอบ ไม่เกิน 7 วัน</p>
        </Panel>
      ) : null}

      {application.status === "president_review" || application.status === "president_approved" ? (
        <Panel className="flex items-center gap-3 border-info-border bg-info-soft text-info-on-soft">
          <Icon name="hourglass_top" className="text-2xl" />
          <p className="font-semibold">{application.status === "president_review" ? "เอกสารครบถ้วนแล้ว — อยู่ระหว่างประธานวิทยาลัยพิจารณา" : "ประธานวิทยาลัยอนุมัติแล้ว — รอเจ้าหน้าที่แจ้งผลการสมัคร"}</p>
        </Panel>
      ) : null}

      {application.eligibilityAnnouncement ? (
        <Panel>
          <SectionTitle icon="campaign" title="ประกาศรายชื่อผู้มีสิทธิ์สอบ" />
          <p className="mb-2 text-sm">รายละเอียดการสอบ: {application.eligibilityAnnouncement.examDetails}</p>
          <AttachmentLink file={application.eligibilityAnnouncement.file} application={application} />
        </Panel>
      ) : null}

      {application.payments.some((payment) => payment.status === "paid") ? (
        <Panel className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" >
          <div className="flex items-start gap-3">
            <Icon name="picture_as_pdf" className="text-2xl text-brand" />
            <div>
              <p className="font-semibold">ใบสมัครและหลักฐานการชำระเงิน</p>
              <p className="text-sm text-muted-foreground">พิมพ์หรือบันทึกเป็นไฟล์ PDF เก็บไว้เป็นหลักฐาน</p>
            </div>
          </div>
          <Button asChild className="h-11 gap-2 rounded-xl px-5" data-student-no-print>
            <a href={`/print/application/${application.id}`} target="_blank" rel="noopener">
              <Icon name="print" className="text-base" /> พิมพ์ / ดาวน์โหลด PDF
            </a>
          </Button>
        </Panel>
      ) : null}

      {application.kind !== "study" && application.status !== "draft" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel>
            <SectionTitle icon="quiz" title="ผลสอบ" />
            {application.examResult ? (
              <p className="text-sm">
                <strong className={application.examResult.decision === "passed" ? "text-success" : "text-danger"}>{application.examResult.decision === "passed" ? "สอบผ่าน" : "สอบไม่ผ่าน"}</strong>
                {application.examResult.note ? ` · ${application.examResult.note}` : ""}
                <span className="block text-xs text-muted-foreground">บันทึกเมื่อ {new Date(application.examResult.recordedAt).toLocaleString("th-TH")}{application.examResult.revisions?.length ? ` · แก้ไขผลแล้ว ${application.examResult.revisions.length} ครั้ง` : ""}</span>
              </p>
            ) : <p className="text-sm text-muted-foreground">{application.status === "eligible" ? "มีสิทธิ์สอบแล้ว รอประกาศผลสอบ" : "ยังไม่ประกาศผลสอบ"}</p>}
          </Panel>
          {application.kind === "approval_exam" && (
            <Panel>
              <SectionTitle icon="workspace_premium" title="ผลอนุมัติหนังสืออนุมัติ" subtitle="พิจารณาโดยสภาเภสัชกรรม หลังสอบผ่าน" />
              {application.councilApproval ? (
                <div className="space-y-1 text-sm">
                  <p><strong className={application.councilApproval.decision === "approved" ? "text-success" : "text-danger"}>{application.councilApproval.decision === "approved" ? "สภาฯ อนุมัติ" : "สภาฯ ไม่อนุมัติ"}</strong></p>
                  <p>การประชุมครั้งที่ {application.councilApproval.meetingNo} · ประกาศเลขที่ {application.councilApproval.announcementNo}</p>
                  {application.councilApproval.letterNo ? <p>หนังสืออนุมัติเลขที่ {application.councilApproval.letterNo}</p> : null}
                </div>
              ) : application.approvalLetterNo ? (
                <p className="text-sm">หนังสืออนุมัติเลขที่ <strong>{application.approvalLetterNo}</strong></p>
              ) : <p className="text-sm text-muted-foreground">{application.status === "passed" ? "สอบผ่านแล้ว รอสภาเภสัชกรรมพิจารณา" : "ยังไม่ถึงขั้นพิจารณา"}</p>}
            </Panel>
          )}
        </div>
      )}

      {application.institutionResult ? (
        <Panel><p className="text-sm">ผลคัดเลือกของสถาบันฝึกอบรม: <strong className={application.institutionResult.decision === "passed" ? "text-success" : "text-danger"}>{application.institutionResult.decision === "passed" ? "ผ่าน" : "ไม่ผ่าน"}</strong></p></Panel>
      ) : null}

      {application.status === "needs_revision" ? (
        <Panel>
          <SectionTitle icon="question_answer" title="ข้อสอบถามจากเจ้าหน้าที่" subtitle={application.history.findLast((entry) => entry.action === "request_revision")?.note ?? "กรุณาแก้ไขเอกสารตามหมายเหตุ"} />
          <label htmlFor="revision-reply" className="mb-1.5 block text-sm font-medium">คำชี้แจงของคุณ</label>
          <Textarea id="revision-reply" value={reply} onChange={(event) => setReply(event.target.value)} />
          {step ? null : <Button className="mt-3 h-11" disabled={busy || !reply.trim()} onClick={() => void submit()}>ส่งคำชี้แจง</Button>}
        </Panel>
      ) : null}

      {editing && step && (
        <Panel>
          <nav aria-label="ขั้นตอนใบสมัคร" className="mb-5 overflow-x-auto">
            <ol className="flex min-w-max gap-2">
              {steps.map((item, index) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={index === stepIndex ? "step" : undefined}
                    onClick={() => { setErrors([]); setStepIndex(index); }}
                    className={cn("rounded-full border px-3 py-1.5 text-xs font-medium", index === stepIndex ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:bg-surface-container-low")}
                  >
                    {index + 1}. {item.title}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <SectionTitle icon="edit_document" title={step.title} subtitle={application.status === "needs_revision" ? "แนบไฟล์ใหม่แทนเอกสารที่เจ้าหน้าที่ขอให้แก้ไข" : undefined} />
          <FormRenderer step={step} answers={answers} context={application.context} locked={locked} errors={errors} onChange={change} />
          {errors.length > 0 && (
            <div role="alert" className="mt-4 rounded-xl border border-danger-border bg-danger-soft p-4 text-sm text-danger-on-soft">
              <p className="font-semibold">กรุณาแก้ไขก่อนไปขั้นถัดไป</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">{errors.map((error) => <li key={`${error.fieldId}-${error.message}`}>{error.message}</li>)}</ul>
            </div>
          )}
          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-between">
            <Button variant="outline" className="h-11" disabled={stepIndex === 0 || busy} onClick={() => { setErrors([]); setStepIndex((current) => current - 1); }}>ย้อนกลับ</Button>
            <div className="flex flex-col gap-3 sm:flex-row">
              {application.status === "draft" && <Button variant="outline" className="h-11" disabled={busy} onClick={() => void saveAsDraft()}>บันทึกร่าง</Button>}
              {stepIndex < steps.length - 1
                ? <Button className="h-11" disabled={busy} onClick={() => void goNext()}>ถัดไป</Button>
                : <Button className="h-11" disabled={busy} onClick={() => void submit()}>{application.status === "needs_revision" ? "ส่งคำชี้แจงและเอกสารแก้ไข" : "ส่งใบสมัคร"}</Button>}
            </div>
          </div>
        </Panel>
      )}

      {canPay && due && (
        <Panel>
          <SectionTitle icon="payments" title={paymentPurposeLabel[due.purpose]} subtitle="ระบบชำระเงินจำลอง (Mock Payment Adapter) — ไม่มีการตัดเงินจริง" />
          {due.amount === undefined ? (
            <p className="rounded-xl border border-warning-border bg-warning-soft p-4 text-sm text-warning-on-soft">ยังไม่มีอัตราค่าธรรมเนียมของรายการนี้ในประกาศ เจ้าหน้าที่จะกำหนดยอดก่อนเปิดให้ชำระ</p>
          ) : (
            <div className="space-y-3">
              {due.demo ? <p className="rounded-xl border border-warning-border bg-warning-soft p-3 text-sm text-warning-on-soft">อัตราตัวอย่าง (ระบบเดโม่) — ประกาศยังไม่ระบุอัตราของรายการนี้</p> : null}
              {due.purpose === "tuition" && plan ? <p className="text-xs text-muted-foreground">ค่าลงทะเบียนภาคที่ {paidTerms(application) + 1} จาก {plan.terms} ภาค (1 ปีการศึกษา = 2 ภาค)</p> : null}
              {application.payments.at(-1)?.status === "failed" && application.payments.at(-1)?.purpose === due.purpose ? (
                <p role="alert" className="rounded-xl border border-danger-border bg-danger-soft p-3 text-sm text-danger-on-soft">การชำระครั้งก่อนไม่สำเร็จ (เลขอ้างอิง {application.payments.at(-1)!.reference}) — ลองใหม่อีกครั้งหรือเปลี่ยนช่องทาง</p>
              ) : null}
              <DemoPayment amount={due.amount} reference={reference} payee={payeeFor(application, due.purpose)} busy={busy} onPay={pay} />
            </div>
          )}
        </Panel>
      )}

      {canActOn(actor, application, "enroll") && (
        <Panel>
          <SectionTitle icon="how_to_reg" title="สอบคัดเลือกผ่านแล้ว — ลงทะเบียนเข้ารับการฝึกอบรม" subtitle="ลงทะเบียนแล้วชำระค่าลงทะเบียน จากนั้นขึ้นทะเบียนสมาชิกวิสามัญ (ถ้ายังไม่เป็นสมาชิก)" />
          <Button className="h-11" disabled={busy} onClick={() => void run(() => persist(enroll(application, actor, new Date().toISOString()), "ลงทะเบียนเข้ารับการฝึกอบรมแล้ว"))}>ลงทะเบียนเข้ารับการฝึกอบรม</Button>
        </Panel>
      )}

      {membership.record && (registryTarget || application.history.some((entry) => entry.action === "approve_registration")) ? (
        <Panel>
          <p className="text-sm">
            สถานะสมาชิกราชวิทยาลัย: <span className="font-semibold">{membershipStatusLabel[effectiveMembershipStatus(membership.record, new Date().toISOString())]}</span>
            {registryTarget && registrationPaid(application, registryTarget) ? ` · ชำระค่าสมาชิก${registryTarget === "ordinary" ? "สามัญ" : "วิสามัญ"}แล้ว รอเจ้าหน้าที่ราชวิทยาลัยอนุมัติขึ้นทะเบียน` : ""}
          </p>
        </Panel>
      ) : null}

      {application.status === "enrolled" || application.status === "completed" ? (
        <Panel className="space-y-4"><TrainingRecord application={application} actor={actor} /><CompletionReportStatus application={application} /></Panel>
      ) : null}

    </StudentPage>
  );
}
