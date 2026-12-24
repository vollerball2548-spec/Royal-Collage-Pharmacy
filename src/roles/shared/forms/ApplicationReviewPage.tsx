"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { browserNotificationAdapter } from "@/data/notifications/adapter";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { FileUploadField } from "@/roles/shared/components/forms/FileUploadField";
import { AttachmentLink } from "@/roles/shared/components/forms/AttachmentLink";
import { attachmentStorage } from "@/data/attachments/attachment-store";
import { EmptyState, ForbiddenState } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { templateForApplication } from "@/domain/applications/catalog";
import { notificationFor, registryQueue } from "@/domain/applications/follow-up";
import { applicationStatusMeta, COMPLETION_SCORES, documentReviewMeta, licenseStatusLabel, paymentPurposeLabel, programKindOf, type Application, type ApplicationStatus } from "@/domain/applications/model";
import {
  actionLabel,
  applicationFeeVerified,
  approveEligibility,
  approveForPublication,
  canActOn,
  canReviewAsCollegePresident,
  certifyCompletion,
  endorseCompletionReport,
  forwardCompletionReport,
  forwardToPresident,
  proposeCompletionReport,
  proposeResult,
  publishEligibility,
  submitCompletionReport,
  recordCouncilApproval,
  recordResult,
  recordSelection,
  reject,
  requestRevision,
  returnCompletionReport,
  returnToStaff,
  reviewDocument,
  reviseResult,
  setFee,
  verifyPayment,
  type ApplicationAction,
} from "@/domain/applications/workflow";
import { programKindMeta, type ProgramKind } from "@/domain/master-data/model";
import { isVisible } from "@/domain/forms/evaluate";
import type { FileValue } from "@/domain/forms/schema";
import { createAuditActorSnapshot, useAuditLog } from "@/roles/shared/features/audit";
import { inStaffScope } from "@/domain/applications/attachments";
import { formatFileSize } from "@/roles/shared/features/file-metadata";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { readPortalSession } from "@/roles/shared/features/roles/mock-login";
import { isCollegePresident, isCollegeStaff, isRoyalCollegeStaff, isTrainingInstitution } from "@/roles/shared/features/roles/education-workflow-access";
import type { RoleAssignment } from "@/roles/shared/features/roles/role-assignment";
import { ApplicationHistory, ApplicationTimeline, DocumentChecklist } from "./ApplicationParts";
import { CompletionReportStatus } from "./CompletionReportStatus";
import { displayValue } from "./FormRenderer";
import { TrainingRecord } from "./TrainingRecord";
import { applicationActorFor, useApplicationActor, useApplications } from "./use-applications";
import { useMembershipRegistration } from "./use-membership-registration";

export type ReviewMode = "eligibility" | "results" | "college" | "president";

const MODE_STATUSES: Readonly<Record<ReviewMode, readonly ApplicationStatus[]>> = {
  eligibility: ["payment_review", "under_review", "needs_revision", "awaiting_payment", "eligible", "rejected", "enrolled", "completed"],
  results: ["eligible", "passed", "failed", "approval_issued", "approval_denied", "awaiting_tuition", "membership_pending", "enrolled", "completed"],
  college: ["under_review", "needs_revision", "awaiting_president", "president_approved", "eligible", "passed", "failed", "rejected", "enrolled", "completed"],
  president: ["awaiting_president", "enrolled"],
};

type StatTone = "brand" | "success" | "warning" | "danger";
const STAT_TONE: Readonly<Record<StatTone, { card: string; icon: string }>> = {
  brand: { card: "border-brand-border bg-card", icon: "bg-brand-soft text-brand-on-soft" },
  success: { card: "border-success-border bg-success-soft", icon: "bg-success/15 text-success-on-soft" },
  warning: { card: "border-warning-border bg-warning-soft", icon: "bg-warning/15 text-warning-on-soft" },
  danger: { card: "border-danger-border bg-danger-soft", icon: "bg-danger/15 text-danger-on-soft" },
};

const REVIEW_STATS: readonly { label: string; icon: string; tone: StatTone; statuses: readonly ApplicationStatus[] }[] = [
  { label: "ตรวจแล้ว", icon: "check", tone: "success", statuses: ["awaiting_president", "president_approved", "eligible", "passed", "failed", "rejected", "enrolled", "completed"] },
  { label: "รอตรวจ", icon: "hourglass_top", tone: "warning", statuses: ["payment_review", "under_review"] },
  { label: "รอแก้ไขเอกสาร", icon: "close", tone: "danger", statuses: ["needs_revision"] },
];
const MODE_STATS: Readonly<Record<ReviewMode, typeof REVIEW_STATS>> = {
  eligibility: REVIEW_STATS,
  college: REVIEW_STATS,
  results: [
    { label: "ผ่าน", icon: "check", tone: "success", statuses: ["passed", "approval_issued", "awaiting_tuition", "membership_pending", "enrolled", "completed"] },
    { label: "รอบันทึกผลสอบ", icon: "hourglass_top", tone: "warning", statuses: ["eligible"] },
    { label: "ไม่ผ่าน", icon: "close", tone: "danger", statuses: ["failed", "approval_denied"] },
  ],
  president: [
    { label: "รอพิจารณา", icon: "hourglass_top", tone: "warning", statuses: ["awaiting_president"] },
    { label: "รอรับรองรายงานผล", icon: "assignment_turned_in", tone: "success", statuses: ["enrolled"] },
  ],
};

/** ชื่อสถานะแบบสั้นสำหรับแถวรายการและป้ายใหญ่ — ชื่อเต็มอยู่ใน title */
const SHORT_STATUS: Partial<Record<ApplicationStatus, string>> = {
  payment_review: "รอตรวจการชำระ",
  under_review: "รอตรวจ",
  needs_revision: "รอแก้เอกสาร",
  awaiting_president: "รอประธานพิจารณา",
  president_approved: "ประธานอนุมัติแล้ว",
  eligible: "มีสิทธิ์สอบ",
  rejected: "ไม่ผ่านคุณสมบัติ",
  failed: "สอบไม่ผ่าน",
  awaiting_tuition: "รอชำระค่าลงทะเบียน",
  membership_pending: "รอขึ้นทะเบียน",
  approval_issued: "อนุมัติแล้ว",
  approval_denied: "ไม่อนุมัติ",
};
const STATUS_ICON = { success: "check", danger: "close", warning: "edit_square", info: "hourglass_top", neutral: "remove" } as const;
const DOCUMENT_ICON = {
  approved: { name: "check_circle", className: "text-success" },
  pending: { name: "schedule", className: "text-info" },
  needs_revision: { name: "error", className: "text-warning" },
  rejected: { name: "cancel", className: "text-danger" },
} as const;

function StatusPill({ status, large = false }: { status: ApplicationStatus; large?: boolean }) {
  const { label, variant } = applicationStatusMeta[status];
  return (
    <Badge variant={variant} title={label} className={cn("h-auto rounded-full whitespace-normal text-center leading-snug", large ? "gap-1.5 px-4 py-1.5 text-sm font-semibold" : "px-2.5 py-1")}>
      {large ? <Icon name={STATUS_ICON[variant]} className="text-lg!" /> : null}
      {SHORT_STATUS[status] ?? label}
    </Badge>
  );
}

const PANEL_HEIGHT = "lg:h-[calc(100dvh-6rem)] lg:min-h-[44rem]";
const PAGE_SIZE = 10;
const SELECT_CLASS = "h-11 min-w-0 rounded-xl border border-input bg-card px-3 text-sm";
const TAB_CLASS = "h-12 flex-none rounded-none px-3 text-muted-foreground data-active:text-primary after:bg-primary group-data-horizontal/tabs:after:bottom-0 group-data-horizontal/tabs:after:h-1";

function Icon({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden="true" className={cn("material-symbols-outlined leading-none", className)}>{name}</span>;
}

/** แต่ละโหมดผูกกับบทบาทเดิมของระบบ ไม่สร้างบทบาทใหม่ */
function canUseReviewMode(session: Parameters<typeof isCollegeStaff>[0], mode: ReviewMode) {
  // ประธานวิทยาลัยและสถาบันฝึกอบรมใช้โหมดตรวจใบสมัครเดียวกัน แต่โดเมนยังจำกัดขอบเขตข้อมูลของแต่ละองค์กร
  if (mode === "college") return isCollegeStaff(session) || isTrainingInstitution(session);
  if (mode === "president") return isCollegePresident(session);
  // ผลสอบ: เจ้าหน้าที่วิทยาลัย/สถาบันบันทึก ราชวิทยาลัยบันทึกมติสภาฯ และขึ้นทะเบียน
  if (mode === "results") return isRoyalCollegeStaff(session) || isCollegeStaff(session) || isTrainingInstitution(session);
  return isRoyalCollegeStaff(session);
}

function toFile(file: { name: string; type: string; size: number } | undefined): FileValue | undefined {
  return file ? { name: file.name, type: file.type, size: file.size, uploadedAt: new Date().toISOString() } : undefined;
}

/** แนบ PDF แล้วเก็บไฟล์จริงใน Attachment Adapter ก่อนผูก ref กับไฟล์ที่เลือกไว้ */
function PdfField({ label, file, onChange, required = true }: { label: string; required?: boolean; file?: FileValue; onChange: (update: (current?: FileValue) => FileValue | undefined) => void }) {
  return (
    <FileUploadField
      compact
      label={label}
      required={required}
      acceptedTypes={["application/pdf"]}
      value={file ? { name: file.name, type: file.type, size: file.size, lastModified: 0 } : undefined}
      onChange={(next) => onChange(() => toFile(next))}
      onFile={(raw) => {
        void attachmentStorage.put(raw).then((ref) => onChange((current) => (current?.name === raw.name ? { ...current, ref } : current)))
          .catch((problem) => toast.error(problem instanceof Error ? problem.message : "เก็บไฟล์ไม่สำเร็จ"));
      }}
    />
  );
}

const PROGRAM_KIND_ICON: Readonly<Record<ProgramKind, string>> = {
  cpe: "schedule",
  credit_bank: "account_balance_wallet",
  higher_diploma: "workspace_premium",
  residency: "local_hospital",
  approval_exam: "verified",
};

/** ป้ายบอกว่าใบสมัครนี้เป็นหลักสูตรแบบไหน */
function ProgramKindTag({ application }: { application: Application }) {
  const kind = programKindOf(application);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-soft px-2 py-1 text-xs font-semibold text-brand-on-soft">
      <span aria-hidden="true" className="material-symbols-outlined text-base">{PROGRAM_KIND_ICON[kind]}</span>
      {programKindMeta[kind].label}
    </span>
  );
}

const formatDateTime = (iso: string) => new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" });

const EMPTY_ANNOUNCEMENT: { meetingNo: string; no: string; examDetails: string; file?: FileValue } = { meetingNo: "", no: "", examDetails: "" };
const EMPTY_CRITERIA = { startDate: "", endDate: "", confirmed: false, practice: "", written: "", practical: "" };

export function ApplicationReviewPage({ title, description, mode = "eligibility", presidentTerm }: { title: string; description: string; mode?: ReviewMode; presidentTerm?: RoleAssignment }) {
  const actor = useApplicationActor(presidentTerm);
  const { session, isReady: sessionReady } = usePortalSession();
  const { appendEvent } = useAuditLog();
  const { applications, isReady, save, update } = useApplications();
  const [status, setStatus] = useState<ApplicationStatus | "all">("all");
  const [programKind, setProgramKind] = useState<ProgramKind | "all">("all");
  const [round, setRound] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"latest" | "oldest">("latest");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState("detail");
  const pickedByUser = useRef(false);
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [announcement, setAnnouncement] = useState(EMPTY_ANNOUNCEMENT);
  const [criteria, setCriteria] = useState(EMPTY_CRITERIA);
  const [council, setCouncil] = useState<{ meetingNo: string; announcementNo: string; letterNo: string; file?: FileValue }>({ meetingNo: "", announcementNo: "", letterNo: "" });
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const detailRef = useRef<HTMLDivElement>(null);

  const allowed = Boolean(actor && canUseReviewMode(session, mode));
  const scoped = useMemo(() => applications.filter((item) => allowed && actor && MODE_STATUSES[mode].includes(item.status) &&
    (mode === "president"
      // ประธานเห็นเฉพาะใบสมัครที่ส่งมาพิจารณาและรายงานผลที่เจ้าหน้าที่เสนอมา
      ? canReviewAsCollegePresident(actor, item) || canActOn(actor, item, "endorse_report")
      : inStaffScope(item, actor.role, actor.organisationId)))
    // updatedAt เปลี่ยนทุกครั้งที่ส่งใบสมัครหรือมีขั้นตอนใหม่ — ล่าสุดอยู่บนสุด
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [actor, allowed, applications, mode]);
  const rounds = [...new Map(scoped.flatMap((item) => (item.roundId ? [[item.roundId, item.roundLabel ?? item.roundId] as const] : [])))];
  const inRound = scoped.filter((item) => round === "all" || item.roundId === round);
  const inStatus = inRound.filter((item) => status === "all" || item.status === status);
  const needle = query.trim().toLowerCase();
  const matching = inStatus.filter((item) => (programKind === "all" || programKindOf(item) === programKind) &&
    (!needle || [item.applicantName, item.id, item.licenseNumber].some((text) => text.toLowerCase().includes(needle))));
  const visible = sort === "latest" ? matching : [...matching].reverse();
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  // เลขหน้าไม่เกิน 3 ปุ่มรอบหน้าปัจจุบัน
  const firstNumber = Math.max(1, Math.min(currentPage - 1, pageCount - 2));
  const pageNumbers = Array.from({ length: Math.min(3, pageCount) }, (_, index) => firstNumber + index);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const selected = visible.find((item) => item.id === selectedId);
  const queue = mode === "results" ? registryQueue(scoped) : [];

  const clearInputs = () => {
    setNote("");
    setAmount("");
    setAnnouncement(EMPTY_ANNOUNCEMENT);
    setCriteria(EMPTY_CRITERIA);
    setCouncil({ meetingNo: "", announcementNo: "", letterNo: "" });
  };

  // เปิดใบล่าสุดให้ครั้งเดียวตอนโหลด — หลังจากนั้นไม่เลื่อนไปใบอื่นเอง กันกดอนุมัติผิดใบ
  if (selectedId === null && isReady && scoped.length > 0) setSelectedId(scoped[0]!.id);

  /** เปลี่ยนตัวกรองแล้วกลับไปหน้าแรกของรายการ */
  const filterBy = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(1);
  };

  const select = (id: string) => {
    pickedByUser.current = true;
    setSelectedId(id);
    setDetailTab("detail");
    clearInputs();
  };

  // รายการยาว: กดใบล่างๆ แล้วรายละเอียดอยู่นอกจอ ผู้ใช้จะเหมือนกดไม่ติด — เลื่อนหลังรายละเอียดแสดงแล้ว
  useEffect(() => {
    const detail = detailRef.current;
    if (!selectedId || !detail || !pickedByUser.current) return;
    const { top } = detail.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight / 2) detail.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [selectedId]);

  const act = async (label: string, work: (application: Application) => Application) => {
    if (!selected || !actor || !allowed || writing.current) return;
    writing.current = true;
    setBusy(true);
    try {
      const next = await update(selected, (current) => {
        const currentSession = readPortalSession({ persistMigration: false });
        const currentActor = applicationActorFor(currentSession, presidentTerm);
        if (!currentSession || !currentActor || !canUseReviewMode(currentSession, mode) ||
            currentActor.userId !== actor.userId || currentActor.organisationId !== actor.organisationId) {
          throw new Error("สิทธิ์การเข้าถึงเปลี่ยนแปลง กรุณาเข้าสู่ระบบใหม่");
        }
        const next = work(current);
        const event = appendEvent({
          actor: createAuditActorSnapshot(currentSession),
          action: "application.update",
          resource: { type: "application", id: current.id, label: current.offeringTitle, organisationId: currentSession.organisation.id },
          before: { status: current.status, examResult: current.examResult?.decision ?? null },
          after: { status: next.status, examResult: next.examResult?.decision ?? null },
          reason: label,
          evidenceReference: `application:${current.id}`,
        });
        if (!event) throw new Error("บันทึกประวัติการดำเนินการไม่สำเร็จ จึงยังไม่บันทึกการเปลี่ยนแปลง");
        return next;
      });
      const message = notificationFor(selected, next);
      if (message) await browserNotificationAdapter().send(message).catch(() => toast.warning("บันทึกแล้ว แต่ส่งอีเมลแจ้งผู้สมัครไม่สำเร็จ"));
      clearInputs();
      toast.success(message ? `${label} · แจ้งผู้สมัครทางอีเมลแล้ว (ระบบจำลอง)` : label);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ดำเนินการไม่สำเร็จ");
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };

  const approveRegistration = useMembershipRegistration(applications, save);

  const at = () => new Date().toISOString();
  const can = (action: Parameters<typeof canActOn>[2]) => Boolean(selected && actor && canActOn(actor, selected, action));
  const showDocuments = mode !== "results";
  const resultActions = mode === "college" || mode === "results";
  const president = mode === "president";
  const attached = selected?.documents.filter((document) => document.file).length ?? 0;
  const applicantInfo = selected ? [
    ["เลขที่ใบอนุญาต", selected.licenseNumber],
    ["วันเกิด", selected.answers.birthDate],
    ["โทรศัพท์", selected.answers.mobilePhone],
    ["อีเมล", selected.answers.email],
  ].filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== "") : [];
  const courseInfo = selected ? [
    ["หลักสูตร", selected.offeringTitle],
    ["รายวิชา", selected.subject ? `${selected.subject.code} ${selected.subject.titleTh}` : undefined],
    ["สถาบัน", selected.institutionName ? `${selected.institutionCode ?? ""} ${selected.institutionName}`.trim() : undefined],
    ["รอบรับสมัคร", selected.roundLabel],
    ["ส่งใบสมัคร", selected.submittedAt ? formatDateTime(selected.submittedAt) : undefined],
  ].filter((entry): entry is [string, string] => Boolean(entry[1])) : [];
  if (sessionReady && !allowed) return <ForbiddenState description="บัญชีนี้ไม่มีสิทธิ์ดำเนินการในขั้นตอนนี้" />;

  return (
    <PageShell size="full" className="space-y-5 md:px-2">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <div aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-2/5 md:block">
          <Image src="/images/banner/photo-shelf.png" alt="" fill sizes="(min-width: 768px) 40vw, 1px" className="object-cover object-[50%_12%]" />
          <div className="absolute inset-0 bg-linear-to-r from-card via-card/70 to-card/10" />
        </div>
        <div className="relative flex items-start gap-4 p-5 md:w-3/4 md:p-6">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Icon name={showDocuments ? "assignment" : "workspace_premium"} className="text-3xl!" /></span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-foreground md:text-3xl">{title}</h1>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
        {[{ label: "ใบสมัครทั้งหมด", icon: "assignment", tone: "brand" as const, statuses: MODE_STATUSES[mode] }, ...MODE_STATS[mode]].map((stat) => (
          <div key={stat.label} className={cn("flex items-center gap-3 rounded-2xl border p-4", STAT_TONE[stat.tone].card)}>
            <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", STAT_TONE[stat.tone].icon)}><Icon name={stat.icon} className="text-2xl!" /></span>
            <p className="min-w-0 text-sm font-medium">{stat.label}
              <span className="block text-xl font-bold tabular-nums">{inRound.filter((item) => stat.statuses.includes(item.status)).length} <span className="text-base font-semibold">ราย</span></span>
            </p>
          </div>
        ))}
        {rounds.length > 0 && (
          <div className="col-span-2 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 lg:col-span-1">
            <Icon name="calendar_month" className="text-2xl text-primary" />
            <div className="min-w-0 flex-1">
              <label htmlFor="application-round-filter" className="text-xs font-medium">รอบรับสมัคร</label>
              <select id="application-round-filter" className="mt-1 block h-8 w-full min-w-0 truncate rounded-lg bg-card text-sm font-semibold" value={round} onChange={(event) => filterBy(setRound)(event.target.value)}>
                <option value="all">ทุกรอบ</option>
                {rounds.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor="application-status-filter" className="shrink-0 text-sm font-medium">สถานะ</label>
          <select id="application-status-filter" className={cn(SELECT_CLASS, "flex-1 lg:w-44")} value={status} onChange={(event) => filterBy(setStatus)(event.target.value as typeof status)}>
            <option value="all">ทั้งหมด</option>
            {MODE_STATUSES[mode].map((item) => <option key={item} value={item}>{applicationStatusMeta[item].label}</option>)}
          </select>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor="application-kind-filter" className="shrink-0 text-sm font-medium">ประเภทหลักสูตร</label>
          <select id="application-kind-filter" className={cn(SELECT_CLASS, "flex-1 lg:w-56")} value={programKind} onChange={(event) => filterBy(setProgramKind)(event.target.value as typeof programKind)}>
            <option value="all">ทุกประเภท ({inStatus.length})</option>
            {(Object.keys(programKindMeta) as ProgramKind[]).map((kind) => <option key={kind} value={kind}>{programKindMeta[kind].label} ({inStatus.filter((item) => programKindOf(item) === kind).length})</option>)}
          </select>
        </div>
        <div className="relative min-w-0 flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xl text-muted-foreground" />
          <Input type="search" aria-label="ค้นหาใบสมัคร" placeholder="ค้นหาชื่อผู้สมัคร / เลขที่ใบสมัคร" className="h-11 border-input bg-card pl-10" value={query} onChange={(event) => filterBy(setQuery)(event.target.value)} />
        </div>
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

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
        <section aria-label="รายการใบสมัคร" className={cn("@container flex flex-col overflow-hidden rounded-2xl border border-border bg-card", PANEL_HEIGHT)}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 className="text-lg font-semibold">รายการใบสมัคร ({visible.length} ราย)</h2>
            <label className="flex items-center gap-2 text-sm">เรียง
              <select className="h-9 rounded-lg border border-input bg-card px-2 text-sm" value={sort} onChange={(event) => filterBy(setSort)(event.target.value as typeof sort)}>
                <option value="latest">ล่าสุด</option>
                <option value="oldest">เก่าสุด</option>
              </select>
            </label>
          </div>
          {!isReady ? <p role="status" className="p-5 text-sm text-muted-foreground">กำลังโหลด…</p> : visible.length === 0 ? (
            <div className="flex-1 p-5">{scoped.length > 0 ? <EmptyState icon="search_off" title="ไม่พบใบสมัครที่ตรงเงื่อนไข" description="ลองเปลี่ยนตัวกรองหรือคำค้นหา" /> : <EmptyState title="ยังไม่มีใบสมัคร" description={president ? "ใบสมัครและรายงานผลที่เจ้าหน้าที่วิทยาลัยส่งให้คุณพิจารณาจะแสดงที่นี่" : showDocuments ? "ใบสมัครที่ส่งแล้วในขอบเขตของคุณจะแสดงที่นี่" : "ใบสมัครที่มีสิทธิ์สอบแล้วจะแสดงที่นี่"} />}</div>
          ) : (
            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
              {visible.slice(pageStart, pageStart + PAGE_SIZE).map((item) => {
                const lastAction = actionLabel[item.history.at(-1)?.action as ApplicationAction];
                const toFix = item.documents.filter((document) => document.status === "needs_revision" || document.status === "rejected").length;
                return (
                  <li key={item.id} className="border-b border-border pb-1 last:border-b-0">
                    <button type="button" disabled={busy} aria-pressed={item.id === selectedId} onClick={() => select(item.id)} className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-surface-container-low focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-pressed:bg-brand-soft/50">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-container text-brand-on-soft"><Icon name="person" /></span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5 @md:flex-row @md:items-center @md:gap-3">
                        <span className="min-w-0 flex-1 text-sm leading-snug">
                          <span className="block truncate font-semibold">{item.applicantName}</span>
                          <span className="block truncate font-mono text-xs text-muted-foreground">{item.id}</span>
                          <span className="block truncate text-xs" title={`${programKindMeta[programKindOf(item)].label} · ${item.offeringTitle}`}>
                            <span className="font-semibold text-primary">{programKindMeta[programKindOf(item)].short}</span> · {item.offeringTitle}{item.subject ? ` · ${item.subject.titleTh}` : ""}
                          </span>
                        </span>
                        <span className="flex items-center justify-between gap-2 @md:contents">
                        <span className="flex shrink-0 items-center gap-1.5 @md:w-28 @md:flex-col">
                          <StatusPill status={item.status} />
                          {toFix > 0 ? <span title={`ต้องแก้ ${toFix} รายการ`} className="inline-flex items-center text-xs text-muted-foreground"><Icon name="attach_file" className="text-base!" />{toFix}<span className="sr-only"> รายการที่ต้องแก้</span></span> : null}
                        </span>
                        <time dateTime={item.updatedAt} title={lastAction} className="shrink-0 text-xs text-muted-foreground @md:w-20 @md:text-right">{formatDateTime(item.updatedAt)}</time>
                        </span>
                      </span>
                      <Icon name="chevron_right" className="shrink-0 text-xl!" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <nav aria-label="หน้ารายการใบสมัคร" className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm">
            <span className="text-muted-foreground">แสดง {visible.length === 0 ? 0 : pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, visible.length)} จาก {visible.length} ราย</span>
            <span className="flex items-center gap-1.5">
              <Button variant="outline" size="icon-lg" className="rounded-lg" aria-label="หน้าแรก" disabled={currentPage === 1} onClick={() => setPage(1)}><Icon name="keyboard_double_arrow_left" className="text-lg!" /></Button>
              <Button variant="outline" size="icon-lg" className="rounded-lg" aria-label="หน้าก่อนหน้า" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><Icon name="chevron_left" className="text-lg!" /></Button>
              {pageNumbers.map((number) => (
                <Button key={number} variant={number === currentPage ? "default" : "outline"} size="icon-lg" className="rounded-lg tabular-nums" aria-label={`หน้า ${number}`} aria-current={number === currentPage ? "page" : undefined} onClick={() => setPage(number)}>{number}</Button>
              ))}
              <Button variant="outline" size="icon-lg" className="rounded-lg" aria-label="หน้าถัดไป" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}><Icon name="chevron_right" className="text-lg!" /></Button>
              <Button variant="outline" size="icon-lg" className="rounded-lg" aria-label="หน้าสุดท้าย" disabled={currentPage === pageCount} onClick={() => setPage(pageCount)}><Icon name="keyboard_double_arrow_right" className="text-lg!" /></Button>
            </span>
          </nav>
        </section>

        <div ref={detailRef} className={cn("min-w-0 scroll-mt-20", PANEL_HEIGHT)}>
        {selected ? (
          <section aria-label="รายละเอียดใบสมัคร" className="@container flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
            <Tabs value={detailTab} onValueChange={setDetailTab} className="min-h-0 flex-1 gap-0">
              <div className="shrink-0 overflow-x-auto border-b border-border px-2 sm:px-3">
                <TabsList variant="line" className="p-0 group-data-horizontal/tabs:h-12">
                  <TabsTrigger value="detail" className={TAB_CLASS}><Icon name="assignment" className="text-xl!" />รายละเอียดใบสมัคร</TabsTrigger>
                  {showDocuments && <TabsTrigger value="documents" className={TAB_CLASS}><Icon name="description" className="text-xl!" />เอกสารประกอบ</TabsTrigger>}
                  <TabsTrigger value="history" className={TAB_CLASS}><Icon name="history" className="text-xl!" />ประวัติการดำเนินการ</TabsTrigger>
                </TabsList>
              </div>

              <div key={selected.id} className="min-h-0 flex-1 overflow-y-auto">
              <div className="flex flex-wrap items-start gap-4 p-4 sm:p-5">
                <span className="flex size-20 shrink-0 items-center justify-center rounded-full bg-brand-soft text-primary"><Icon name="person" className="fill text-6xl!" /></span>
                <div className="min-w-0 flex-1 basis-64 space-y-1.5">
                  <h2 className="text-2xl leading-tight font-bold">{selected.applicantName}</h2>
                  <p className="text-sm font-medium">เลขที่ใบสมัคร: <span className="font-mono font-normal break-all text-muted-foreground">{selected.id}</span></p>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-medium">ประเภทหลักสูตร: <ProgramKindTag application={selected} /></div>
                </div>
                <div className="space-y-1.5 @xl:text-right">
                  <StatusPill status={selected.status} large />
                  <p className="text-xs leading-relaxed text-muted-foreground">อัปเดตล่าสุด<br />{formatDateTime(selected.updatedAt)}</p>
                </div>
              </div>

              <TabsContent value="detail" className="space-y-5 px-4 pb-5 sm:px-5">
            <section aria-labelledby="applicant-info-heading">
              <h3 id="applicant-info-heading" className="mb-2 text-base font-semibold">ข้อมูลผู้สมัคร</h3>
              <div className="overflow-hidden rounded-xl border border-border">
                <dl className="grid gap-px bg-border text-sm @md:grid-cols-2 @2xl:grid-flow-col @2xl:auto-cols-fr @2xl:grid-cols-none">
                  {applicantInfo.map(([label, value]) => <div key={label} className="min-w-0 bg-surface-container-low px-4 py-3 @md:last:odd:col-span-2 @2xl:last:odd:col-span-1"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-0.5 font-semibold break-words">{value}</dd></div>)}
                </dl>
                <dl className="space-y-1 border-t border-border px-4 py-3 text-sm">
                  {courseInfo.map(([label, value]) => <div key={label} className="flex gap-3"><dt className="w-24 shrink-0 text-muted-foreground">{label}</dt><dd className="min-w-0 font-medium">{value}</dd></div>)}
                  <div className="flex gap-3"><dt className="w-24 shrink-0 text-muted-foreground">ทะเบียนสภาฯ</dt><dd className="min-w-0">{selected.councilVerification
                ? `${selected.councilVerification.status === "verified" ? "ตรวจแล้ว" : "ยังไม่ยืนยัน"} · ${licenseStatusLabel[selected.councilVerification.licenseStatus]}${selected.councilVerification.suspended ? " · ถูกพักใช้" : ""} · ตรวจเมื่อ ${selected.councilVerification.checkedAt.slice(0, 10)} (${selected.councilVerification.source})`
                : "ไม่มีผลตรวจ (ใบสมัครรุ่นเก่า)"}</dd></div>
                </dl>
              </div>
            </section>
            {showDocuments && selected.documents.length > 0 && (
              <section aria-labelledby="document-summary-heading">
                <h3 id="document-summary-heading" className="mb-2 flex flex-wrap items-center gap-2 text-base font-semibold">
                  <Icon name={attached === selected.documents.length ? "check_circle" : "error"} className={cn("fill text-xl!", attached === selected.documents.length ? "text-success" : "text-warning")} />
                  เอกสารประกอบการสมัคร <span className={attached === selected.documents.length ? "text-success-on-soft" : "text-warning-on-soft"}>(แนบแล้ว {attached}/{selected.documents.length})</span>
                </h3>
                <div className="grid gap-3 @md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
                  {selected.documents.map((document) => {
                    const mark = DOCUMENT_ICON[document.status];
                    return (
                      <button key={document.documentId} type="button" onClick={() => setDetailTab("documents")} className="flex items-center gap-3 rounded-xl border border-border bg-surface-container-low p-3 text-left transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary"><Icon name={document.file?.type.startsWith("image/") ? "image" : "description"} className="text-xl!" /></span>
                        <span className="min-w-0 flex-1 text-sm">
                          <span className="line-clamp-2 font-medium leading-snug" title={document.label}>{document.label}</span>
                          <span className="block text-xs text-muted-foreground">{document.file ? `${document.file.name.split(".").at(-1)?.toUpperCase()} (${formatFileSize(document.file.size)})` : document.required ? "ยังไม่ได้แนบ" : "ไม่บังคับ · ไม่ได้แนบ"}</span>
                        </span>
                        {document.file ? <span className="shrink-0 self-end" title={documentReviewMeta[document.status].label}><Icon name={mark.name} className={cn("fill text-xl!", mark.className)} /><span className="sr-only">{documentReviewMeta[document.status].label}</span></span> : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
            <section aria-labelledby="progress-heading"><h3 id="progress-heading" className="mb-2 text-base font-semibold">ความคืบหน้า</h3><ApplicationTimeline application={selected} /></section>
            {can("publish_eligibility") && selected.kind === "study" && (
              <fieldset disabled={busy} className="space-y-3 rounded-xl border border-primary/40 bg-brand-soft/20 p-4">
                <p className="text-sm font-semibold">ประธานวิทยาลัยอนุมัติผู้สมัครแล้ว</p>
                <p className="text-xs text-muted-foreground">บันทึกผลอนุมัติเพื่อแจ้งผู้สมัครและเริ่มการฝึกอบรม</p>
                <Button size="sm" onClick={() => void act(actionLabel.publish_eligibility, (app) => publishEligibility(app, actor!, at()))}>{actionLabel.publish_eligibility}</Button>
              </fieldset>
            )}
            {can("publish_eligibility") && selected.kind !== "study" && (
              <fieldset disabled={busy} className="space-y-3 rounded-xl border border-primary/40 bg-brand-soft/20 p-4">
                <p className="text-sm font-semibold">{selected.kind === "approval_exam" ? "ประกาศรายชื่อผู้มีสิทธิ์เข้าสอบความรู้เพื่อขอรับหนังสืออนุมัติ" : "ประกาศรายชื่อผู้มีสิทธิ์เข้ารับการสอบคัดเลือก"}</p>
                <p className="text-xs text-muted-foreground">แนบประกาศรายชื่อและรายละเอียดการสอบเพื่อแจ้งผู้สมัคร หรือเว้นว่างทั้งสองช่องเพื่อบันทึกผลอนุมัติอย่างเดียว</p>
                <div className="space-y-1.5"><label htmlFor="exam-details" className="text-xs font-medium">รายละเอียดการสอบ (วัน เวลา สถานที่)</label><Input id="exam-details" value={announcement.examDetails} onChange={(event) => setAnnouncement({ ...announcement, examDetails: event.target.value })} /></div>
                <PdfField label="ประกาศรายชื่อ (PDF)" required={false} file={announcement.file} onChange={(update) => setAnnouncement((current) => ({ ...current, file: update(current.file) }))} />
                <Button size="sm" onClick={() => void act(actionLabel.publish_eligibility, (app) => publishEligibility(app, actor!, at(), announcement.file || announcement.examDetails.trim() ? { file: announcement.file, examDetails: announcement.examDetails } : undefined))}>{actionLabel.publish_eligibility}</Button>
              </fieldset>
            )}

            {actor && (selected.status === "enrolled" || selected.status === "completed") ? <TrainingRecord key={`${selected.id}:${selected.termReports?.at(-1)?.certifiedAt ?? ""}`} application={selected} actor={actor} act={act} /> : null}

            {can("submit_report") && (
              <fieldset disabled={busy} className="space-y-3 rounded-xl border border-primary/40 bg-brand-soft/20 p-4">
                <p className="text-sm font-semibold">ใบรายงานผลการฝึกอบรม (สถาบันฝึกอบรม)</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5"><label htmlFor="training-start" className="text-xs font-medium">วันเริ่มฝึกอบรม *</label><Input id="training-start" type="date" value={criteria.startDate} onChange={(event) => setCriteria({ ...criteria, startDate: event.target.value })} /></div>
                  <div className="space-y-1.5"><label htmlFor="training-end" className="text-xs font-medium">วันสิ้นสุดการฝึกอบรม *</label><Input id="training-end" type="date" value={criteria.endDate} onChange={(event) => setCriteria({ ...criteria, endDate: event.target.value })} /></div>
                </div>
                {selected.kind === "study" ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {COMPLETION_SCORES.map(({ key, label, min }) => (
                      <div key={key} className="space-y-1.5">
                        <label htmlFor={`score-${key}`} className="text-xs font-medium">{label} (ไม่น้อยกว่าร้อยละ {min}) *</label>
                        <Input id={`score-${key}`} type="number" min={0} max={100} value={criteria[key]} onChange={(event) => setCriteria({ ...criteria, [key]: event.target.value })} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" className="mt-1 accent-primary" checked={criteria.confirmed} onChange={(event) => setCriteria({ ...criteria, confirmed: event.target.checked })} />
                    {selected.offeringId.startsWith("advanced:") ? "เรียนครบ 1 ปี และผ่านการสอบประเมินผลการสำเร็จการศึกษาแล้ว" : "ฝึกอบรมครบตามระยะเวลาและข้อกำหนดของหลักสูตรวุฒิบัตร (4 ปี) แล้ว"}
                  </label>
                )}
                <Button size="sm" onClick={() => void act(actionLabel.submit_report, (app) => submitCompletionReport(app, actor!, at(), { startDate: criteria.startDate, endDate: criteria.endDate, ...(app.kind === "study"
                  ? { scores: { practice: Number(criteria.practice), written: Number(criteria.written), practical: Number(criteria.practical) } }
                  : { confirmed: criteria.confirmed }) }, note || undefined))}>{actionLabel.submit_report}</Button>
              </fieldset>
            )}

            {selected.status === "enrolled" || selected.status === "completed" ? <CompletionReportStatus application={selected} /> : null}

            {can("certify_completion") && (
              <div className="space-y-3 rounded-xl border border-primary/40 bg-brand-soft/20 p-4">
                <p className="text-sm font-semibold">{actionLabel.certify_completion} (ราชวิทยาลัยฯ)</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5"><label htmlFor="completion-meeting" className="text-xs font-medium">ประชุมราชวิทยาลัยครั้งที่ *</label><Input id="completion-meeting" value={announcement.meetingNo} onChange={(event) => setAnnouncement({ ...announcement, meetingNo: event.target.value })} /></div>
                  <div className="space-y-1.5"><label htmlFor="completion-announcement" className="text-xs font-medium">เลขที่ประกาศรับรองรายชื่อ *</label><Input id="completion-announcement" value={announcement.no} onChange={(event) => setAnnouncement({ ...announcement, no: event.target.value })} /></div>
                </div>
                <PdfField label="ไฟล์ประกาศรับรองรายชื่อ (PDF)" file={announcement.file} onChange={(update) => setAnnouncement((current) => ({ ...current, file: update(current.file) }))} />
                <Button size="sm" onClick={() => void act(actionLabel.certify_completion, (app) => certifyCompletion(app, { meetingNo: announcement.meetingNo, announcementNo: announcement.no, announcementFile: announcement.file }, actor!, at()))}>{actionLabel.certify_completion}</Button>
              </div>
            )}

            {mode === "results" && can("issue_approval") && (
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

            <details className="rounded-xl border border-border p-4" open={showDocuments && selected.kind === "approval_exam"}>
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
              </TabsContent>

              {showDocuments && (
              <TabsContent value="documents" className="space-y-5 px-4 pb-5 sm:px-5">
              <fieldset disabled={busy}>
                <p className="mb-2 text-sm font-semibold">ตรวจเอกสารและหลักฐานคุณสมบัติ</p>
                <DocumentChecklist application={selected} reviewActor={actor ?? undefined}>
                  {(documentId) => can("review_document") ? (
                    <span className="flex flex-wrap gap-1">
                      <Button size="sm" variant="outline" onClick={() => void act("ตรวจเอกสาร: ผ่าน", (app) => reviewDocument(app, documentId, "approved", actor!, at()))}>ผ่าน</Button>
                      <Button size="sm" variant="outline" onClick={() => void act("ตรวจเอกสาร: ขอแก้ไข", (app) => reviewDocument(app, documentId, "needs_revision", actor!, at(), note))}>ขอแก้ไข</Button>
                      <Button size="sm" variant="outline" onClick={() => void act("ตรวจเอกสาร: ไม่ผ่าน", (app) => reviewDocument(app, documentId, "rejected", actor!, at(), note))}>ไม่ผ่าน</Button>
                    </span>
                  ) : null}
                </DocumentChecklist>
              </fieldset>
            {showDocuments && selected.payments.length > 0 && (
              <section aria-label="รายการชำระเงิน" className="space-y-2 rounded-xl border border-border p-4">
                <p className="text-sm font-semibold">รายการชำระเงิน</p>
                <ul className="space-y-1 text-sm">
                  {selected.payments.map((payment) => (
                    <li key={payment.chargeId}>
                      {paymentPurposeLabel[payment.purpose]} · {payment.amount.toLocaleString("th-TH")} บาท · {payment.reference} · {payment.status === "paid" ? "ชำระแล้ว" : payment.status === "pending" ? "รอชำระ" : "ชำระไม่สำเร็จ"}
                    </li>
                  ))}
                </ul>
                {applicationFeeVerified(selected) && <p className="text-xs text-muted-foreground">เจ้าหน้าที่วิทยาลัยยืนยันค่าสมัครแล้ว · {selected.applicationFeeVerification?.verifiedBy}</p>}
              </section>
            )}
              </TabsContent>
              )}

              <TabsContent value="history" className="px-4 pb-5 sm:px-5">
                <ApplicationHistory application={selected} />
              </TabsContent>
              </div>
            </Tabs>

            <fieldset disabled={busy} className="shrink-0 space-y-3 border-t border-border bg-card p-4 sm:px-5">
              <legend className="sr-only">ดำเนินการ</legend>
              <div className="flex flex-col gap-3 @xl:flex-row">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <label htmlFor="review-note" className="shrink-0 text-sm font-medium">หมายเหตุ / เหตุผล</label>
                  <Input id="review-note" className="h-10 min-w-0 rounded-xl border-input bg-card" value={note} onChange={(event) => setNote(event.target.value)} />
                </div>
                {can("set_fee") && (
                  <div className="flex items-center gap-3">
                    <label htmlFor="review-amount" className="shrink-0 text-sm font-medium">ยอดค่าธรรมเนียม (บาท)</label>
                    <Input id="review-amount" className="h-10 rounded-xl border-input bg-card @xl:w-32" type="number" min={0} value={amount} onChange={(event) => setAmount(event.target.value)} />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-stretch gap-2.5 *:h-11 *:grow *:rounded-xl *:px-4 *:font-semibold">
                {!president && <Button asChild variant="outline" size="sm"><Link href={`/print/application/${encodeURIComponent(selected.id)}`}><Icon name="download" className="text-lg!" />ดาวน์โหลดใบสมัคร (PDF)</Link></Button>}
                {can("set_fee") && <Button size="sm" variant="outline" disabled={amount === ""} onClick={() => void act(actionLabel.set_fee, (app) => setFee(app, app.status === "passed" ? "tuition" : "application", Number(amount), actor!, at()))}>{selected.status === "passed" ? "กำหนดค่าลงทะเบียน" : "กำหนดค่าสมัคร"}</Button>}
                {showDocuments && can("request_revision") && <Button size="sm" variant="outline" className="border-warning-border bg-warning-soft text-warning-on-soft hover:bg-warning-soft/70" onClick={() => void act(actionLabel.request_revision, (app) => requestRevision(app, actor!, at(), note))}><Icon name="edit_square" className="text-lg!" />{actionLabel.request_revision}</Button>}
                {showDocuments && can("approve_eligibility") && <Button size="sm" onClick={() => void act(actionLabel.approve_eligibility, (app) => approveEligibility(app, actor!, at()))}>อนุมัติสิทธิ์สอบ</Button>}
                {showDocuments && can("reject") && <Button size="sm" variant="outline" className="border-danger-border bg-danger-soft text-danger-on-soft hover:bg-danger-soft/70" onClick={() => void act(actionLabel.reject, (app) => reject(app, actor!, at(), note))}><Icon name="close" className="text-lg!" />{actionLabel.reject}</Button>}
                {can("verify_payment") && <Button size="sm" onClick={() => void act(actionLabel.verify_payment, (app) => verifyPayment(app, actor!, at()))}>{actionLabel.verify_payment}</Button>}
                {can("forward_to_president") && <Button size="sm" onClick={() => void act(actionLabel.forward_to_president, (app) => forwardToPresident(app, actor!, at(), note))}><Icon name="check" className="text-lg!" />{actionLabel.forward_to_president}</Button>}
                {can("return_to_staff") && <Button size="sm" variant="outline" disabled={!note.trim()} onClick={() => void act(actionLabel.return_to_staff, (app) => returnToStaff(app, actor!, at(), note))}>{actionLabel.return_to_staff}</Button>}
                {can("approve_for_publication") && <Button size="sm" onClick={() => void act(actionLabel.approve_for_publication, (app) => approveForPublication(app, actor!, at(), note))}>{actionLabel.approve_for_publication}</Button>}
                {can("record_selection") && <Button size="sm" onClick={() => void act("ผลคัดเลือกของสถาบัน: ผ่าน", (app) => recordSelection(app, "passed", actor!, at(), note))}>ผลคัดเลือกของสถาบัน: ผ่าน</Button>}
                {selected.status === "eligible" && can("record_selection") && <Button size="sm" variant="outline" onClick={() => void act("ผลคัดเลือกของสถาบัน: ไม่ผ่าน", (app) => recordSelection(app, "failed", actor!, at(), note))}>ผลคัดเลือกของสถาบัน: ไม่ผ่าน</Button>}
                {resultActions && can("record_result") && <Button size="sm" onClick={() => void act("บันทึกผลสอบ: ผ่าน", (app) => recordResult(app, "passed", actor!, at(), note || undefined))}>บันทึกผลสอบ: ผ่าน</Button>}
                {resultActions && can("record_result") && <Button size="sm" variant="outline" onClick={() => void act("บันทึกผลสอบ: ไม่ผ่าน", (app) => recordResult(app, "failed", actor!, at(), note || undefined))}>บันทึกผลสอบ: ไม่ผ่าน</Button>}
                {resultActions && can("revise_result") && <Button size="sm" variant="outline" onClick={() => void act(`แก้ไขผลสอบเป็น ${selected.status === "passed" ? "ไม่ผ่าน" : "ผ่าน"}`, (app) => reviseResult(app, app.status === "passed" ? "failed" : "passed", actor!, at(), note))}>แก้ไขผลสอบเป็น “{selected.status === "passed" ? "ไม่ผ่าน" : "ผ่าน"}” (ระบุเหตุผล)</Button>}
                {resultActions && can("propose_result") && <Button size="sm" onClick={() => void act(actionLabel.propose_result, (app) => proposeResult(app, actor!, at()))}>{actionLabel.propose_result}</Button>}
                {can("propose_report") && <Button size="sm" onClick={() => void act(actionLabel.propose_report, (app) => proposeCompletionReport(app, actor!, at(), note || undefined))}>{actionLabel.propose_report}</Button>}
                {can("endorse_report") && <Button size="sm" onClick={() => void act(actionLabel.endorse_report, (app) => endorseCompletionReport(app, actor!, at(), note || undefined))}>{actionLabel.endorse_report}</Button>}
                {can("return_report") && <Button size="sm" variant="outline" disabled={!note.trim()} onClick={() => void act(actionLabel.return_report, (app) => returnCompletionReport(app, actor!, at(), note))}>{actionLabel.return_report}</Button>}
                {can("forward_report") && <Button size="sm" onClick={() => void act(actionLabel.forward_report, (app) => forwardCompletionReport(app, actor!, at(), note || undefined))}>{actionLabel.forward_report}</Button>}
              </div>
            </fieldset>
          </section>
        ) : (
          <section className="flex h-full min-h-72 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground"><Icon name="touch_app" className="text-4xl!" />เลือกใบสมัครจากรายการเพื่อตรวจ</section>
        )}
        </div>
      </div>
    </PageShell>
  );
}
