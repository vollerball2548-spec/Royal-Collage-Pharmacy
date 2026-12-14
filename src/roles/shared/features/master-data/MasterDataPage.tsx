"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { WorkspaceHeader } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { DOCUMENT_TYPES } from "@/domain/forms/templates/documents";
import {
  canManageMasterData,
  canManageRound,
  canManageRounds,
  programKindMeta,
  ROUND_OPTIONAL_DOCUMENTS,
  roundStatusLabel,
  saveCollege,
  saveProgram,
  saveRound,
  saveSubject,
  saveUnit,
  setRoundStatus,
  setSubjectOpenToApplicants,
  subjectLabel,
  unitLabel,
  type College,
  type MasterActor,
  type MasterData,
  type Program,
  type ProgramKind,
  type Round,
  type Subject,
  type Unit,
} from "@/domain/master-data/model";
import { resetMasterData } from "@/domain/master-data/migrate";
import { pendingAdvancedCourses, reviewAgainstReferenceFiles } from "@/domain/master-data/seed";
import type { SubjectReview } from "@/domain/master-data/curriculum-import";
import { curriculumData, shortCourseSubjectData } from "@/roles/shared/data/curriculum";
import { createAuditActorSnapshot, useAuditLog } from "@/roles/shared/features/audit";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { useMasterData } from "./use-master-data";
import { publishedCreditBankProposals } from "@/roles/shared/features/short-course-proposals/model";
import { useShortCourseProposals } from "@/roles/shared/features/short-course-proposals/store";

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm";

/** group = ห่อ checkbox หลายตัว — ใช้ role="group" แทน <label> เพื่อไม่ให้ label ซ้อน label (ชื่อ checkbox จะเพี้ยน) */
function Field({ label, children, wide, group }: { label: string; children: ReactNode; wide?: boolean; group?: boolean }) {
  const className = `space-y-1.5 text-sm ${wide ? "sm:col-span-2" : ""}`;
  const caption = <span className="block text-xs font-medium text-muted-foreground">{label}</span>;
  return group
    ? <div role="group" aria-label={label} className={className}>{caption}{children}</div>
    : <label className={className}>{caption}{children}</label>;
}

function Checks<T extends string>({ options, value, onChange, disabled }: { options: readonly { value: T; label: string }[]; value: readonly T[]; onChange: (next: T[]) => void; disabled?: boolean }) {
  return (
    <div className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-xl border border-border p-2">
      {options.length === 0 ? <span className="text-xs text-muted-foreground">ไม่มีรายการให้เลือก</span> : options.map((option) => (
        <label key={option.value} className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 accent-primary" aria-label={option.label} disabled={disabled} checked={value.includes(option.value)} onChange={(event) => onChange(event.target.checked ? [...value, option.value] : value.filter((item) => item !== option.value))} />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function Editor({ title, onSave, onCancel, disabled, children }: { title: string; onSave: () => void; onCancel: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-primary/40 bg-brand-soft/20 p-5">
      <h3 className="font-semibold">{title}</h3>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
      <div className="flex gap-2"><Button size="sm" disabled={disabled} onClick={onSave}>บันทึก</Button><Button size="sm" variant="outline" onClick={onCancel}>ยกเลิก</Button></div>
    </section>
  );
}

function ActiveBadge({ active }: { active: boolean }) {
  return <Badge variant={active ? "success" : "neutral"}>{active ? "ใช้งาน" : "ปิดใช้งาน"}</Badge>;
}

function Table({ head, rows }: { head: readonly string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-surface-container-low text-left text-xs text-muted-foreground"><tr>{head.map((item) => <th key={item} className="px-3 py-2 font-medium">{item}</th>)}</tr></thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 ? <tr><td colSpan={head.length} className="px-3 py-6 text-center text-muted-foreground">ยังไม่มีข้อมูล</td></tr> : rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex} className="px-3 py-2 align-top">{cell}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

/** Confirmed = รหัสเดิมตรงกับไฟล์ · Imported = ระบบเติมรหัสจากไฟล์ (มีชื่อไฟล์ + SHA-256) · Pending review = ต้องให้เจ้าหน้าที่ตัดสิน */
function ReviewBadge({ review, openToApplicants }: { review?: SubjectReview; openToApplicants?: boolean }) {
  if (!review || review.status === "pending") {
    return (
      <span className="inline-flex flex-wrap gap-1">
        <Badge variant="outline" className="border-warning-border bg-warning-soft text-warning-on-soft" title={review?.reason}>รอตรวจสอบ</Badge>
        <Badge variant="outline">{openToApplicants ? "เจ้าหน้าที่อนุญาตให้สมัคร" : "ซ่อนจากหน้าสมัคร"}</Badge>
      </span>
    );
  }
  if (review.status === "imported") {
    return <Badge variant="outline" title={review.codeSource.files.map((file) => `${file.file} (SHA-256 ${file.sha256 ?? "—"})`).join(" · ")}>นำเข้าจากไฟล์</Badge>;
  }
  return <Badge variant="outline" title={review.sources.join(" · ")}>ยืนยันแล้ว</Badge>;
}

const newId = (prefix: string) => `${prefix}:${Date.now().toString(36)}`;

/** จัดการวิทยาลัย สถาบัน/หน่วยงาน หลักสูตร รายวิชา และรอบเปิดรับ — ต้นทางของการสมัครทุกเส้นทาง */
export function MasterDataPage() {
  const { session } = usePortalSession();
  const { appendEvent } = useAuditLog();
  const { data, isReady, save } = useMasterData();
  const { proposals } = useShortCourseProposals();
  const [college, setCollege] = useState<College | null>(null);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [program, setProgram] = useState<Program | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [kindFilter, setKindFilter] = useState<ProgramKind | "all">("all");

  if (!isReady || !data || !session) return <PageShell size="wide"><p role="status" className="text-sm text-muted-foreground">กำลังโหลดข้อมูลหลัก…</p></PageShell>;

  const actor: MasterActor = { userId: session.userId, userName: session.displayName, role: session.role, organisationId: session.organisation.id };
  const canEdit = canManageMasterData(session.role);
  const canRounds = canManageRounds(session.role);
  // เจ้าหน้าที่วิทยาลัย/สถาบัน: เห็นเฉพาะแท็บรอบ และเฉพาะหลักสูตรที่ตนประกาศรับสมัครได้
  const roundsOnly = session.role === "institution_admin";
  const openable = data.programs.filter((item) => item.active && canManageRound(actor, item));
  const canEditRound = (item: Round) => canManageRound(actor, data.programs.find((entry) => entry.id === item.programId), item.unitIds);
  const roundsShown = roundsOnly ? data.rounds.filter((item) => openable.some((entry) => entry.id === item.programId)) : data.rounds;
  const collegeName = (code: string) => data.colleges.find((item) => item.code === code)?.name ?? code;
  const programName = (id: string) => data.programs.find((item) => item.id === id)?.titleTh ?? id;

  const commit = async (label: string, work: (current: MasterData) => MasterData, after: () => void) => {
    try {
      const next = work(data);
      const entry = next.audit.at(-1);
      if (entry && next.audit.length > data.audit.length) {
        const event = appendEvent({
          actor: createAuditActorSnapshot(session),
          action: `master_data.${entry.action}`,
          resource: { type: "master_data", id: entry.target, label, organisationId: session.organisation.id },
          before: null,
          after: { action: entry.action },
          reason: entry.note ?? label,
          evidenceReference: `master:${entry.target}`,
        });
        if (!event) throw new Error("บันทึกประวัติการดำเนินการไม่สำเร็จ จึงยังไม่บันทึกการเปลี่ยนแปลง");
      }
      if (!(await save(next))) throw new Error("บันทึกไม่สำเร็จ");
      toast.success(label);
      after();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "บันทึกไม่สำเร็จ");
    }
  };
  const at = () => new Date().toISOString();

  const reviews = new Map(reviewAgainstReferenceFiles(data.subjects, data.programs).map((review) => [review.subjectId, review]));
  const pendingReviews = [...reviews.values()].filter((review): review is Extract<SubjectReview, { status: "pending" }> => review.status === "pending");
  const subjectTitle = (id: string) => data.subjects.find((item) => item.id === id);

  const programsShown = data.programs.filter((item) => kindFilter === "all" || item.kind === kindFilter);
  const roundProgram = round ? data.programs.find((item) => item.id === round.programId) : undefined;
  const roleOfKind = roundProgram ? programKindMeta[roundProgram.kind].unitRole : undefined;

  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <WorkspaceHeader
        eyebrow={roundsOnly ? "ประกาศรับสมัคร" : "ข้อมูลหลัก"}
        title={roundsOnly ? "รอบรับสมัคร" : "ข้อมูลหลักและรอบรับสมัคร"}
        description={roundsOnly ? "สร้าง เปิด และปิดรอบรับสมัครของหลักสูตรในความรับผิดชอบ รอบที่เปิดจะแสดงในหน้าสมัครทันที" : canRounds ? "จัดการวิทยาลัย สถาบันฝึกอบรม หลักสูตร รายวิชา และเปิด/ปิดรอบรับสมัคร ผู้สมัครเห็นเฉพาะรายการที่ใช้งานและรอบที่เปิดอยู่" : "จัดการวิทยาลัย สถาบันฝึกอบรม หลักสูตร และรายวิชา (การเปิด/ปิดรอบเป็นสิทธิ์ของเจ้าหน้าที่ราชวิทยาลัย)"}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning-border bg-warning-soft p-3 text-xs text-warning-on-soft">
        <p>ข้อมูลทดสอบบันทึกไว้ในเบราว์เซอร์นี้เท่านั้น ไม่ได้บันทึกลงฐานข้อมูลจริง</p>
        {canEdit && (
          <AlertDialog>
            <AlertDialogTrigger asChild><Button size="sm" variant="outline">รีเซ็ตข้อมูลหลักตัวอย่าง</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>รีเซ็ตข้อมูลหลักเป็นข้อมูลตัวอย่างตั้งต้น?</AlertDialogTitle>
                <AlertDialogDescription>
                  วิทยาลัย สถาบัน หลักสูตร รายวิชา และรอบที่เพิ่มหรือแก้ไขไว้จะถูกแทนที่ด้วยข้อมูลตั้งต้น (ย้อนกลับไม่ได้) ·
                  ใบสมัครเดิมไม่ถูกลบ และยังเก็บชื่อหลักสูตร/รอบ/สถาบันไว้ในใบสมัคร แต่รอบที่สร้างเองจะหายจากหน้าสมัคร ·
                  ประวัติการแก้ไขข้อมูลหลักยังเก็บไว้
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
                <AlertDialogAction onClick={() => void commit("รีเซ็ตข้อมูลหลักตัวอย่างแล้ว", (current) => resetMasterData(current, actor, at()), () => undefined)}>ยืนยันรีเซ็ต</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
      <Tabs defaultValue="rounds">
        <TabsList className="flex-wrap">
          <TabsTrigger value="rounds">รอบรับสมัคร / รอบสอบ</TabsTrigger>
          {!roundsOnly && <>
          <TabsTrigger value="programs">หลักสูตร</TabsTrigger>
          <TabsTrigger value="subjects">รายวิชาย่อย (Credit Bank)</TabsTrigger>
          <TabsTrigger value="units">สถาบัน / หน่วยงาน</TabsTrigger>
          <TabsTrigger value="colleges">วิทยาลัย</TabsTrigger>
          <TabsTrigger value="audit">ประวัติการแก้ไข</TabsTrigger>
          </>}
        </TabsList>

        <TabsContent value="rounds" className="space-y-4">
          {(canRounds || roundsOnly) && !round && (
            <div className="flex flex-wrap items-end gap-2">
              <Field label="สร้างรอบใหม่ของหลักสูตร">
                <select className={selectClass} defaultValue="" onChange={(event) => { const programId = event.target.value; if (programId) setRound({ id: newId("round"), programId, label: "", status: "draft", unitIds: [], subjectIds: [], documents: [] }); event.target.value = ""; }}>
                  <option value="">เลือกหลักสูตร…</option>
                  {openable.map((item) => <option key={item.id} value={item.id}>[{programKindMeta[item.kind].short}] {item.titleTh} · {item.collegeCode}</option>)}
                </select>
              </Field>
            </div>
          )}
          {round && roundProgram && (
            <Editor title={`รอบของ ${roundProgram.titleTh}`} onCancel={() => setRound(null)} onSave={() => void commit("บันทึกรอบแล้ว", (current) => saveRound(current, round, actor, at()), () => setRound(null))}>
              <Field label="ชื่อรอบ" wide><Input value={round.label} onChange={(event) => setRound({ ...round, label: event.target.value })} /></Field>
              <Field label="วันเปิดรับสมัคร"><Input type="date" value={round.opensAt ?? ""} onChange={(event) => setRound({ ...round, opensAt: event.target.value || undefined })} /></Field>
              <Field label="วันปิดรับสมัคร"><Input type="date" value={round.closesAt ?? ""} onChange={(event) => setRound({ ...round, closesAt: event.target.value || undefined })} /></Field>
              <Field label="ค่าธรรมเนียม (บาท) — เว้นว่างถ้ายังไม่มีอัตรา"><Input type="number" min={0} value={round.fee ?? ""} onChange={(event) => setRound({ ...round, fee: event.target.value === "" ? undefined : Number(event.target.value) })} /></Field>
              <Field label="จำนวนรับ (หลังบ้าน ไม่แสดงผู้สมัคร)"><Input type="number" min={1} value={round.capacity ?? ""} onChange={(event) => setRound({ ...round, capacity: event.target.value === "" ? undefined : Number(event.target.value) })} /></Field>
              {roleOfKind && (
                <Field label={roleOfKind === "responsible" ? "หน่วยงานที่รับผิดชอบ" : "สถาบันฝึกอบรมที่เปิดในรอบนี้"} wide group>
                  <Checks options={data.units.filter((item) => roundProgram.unitIds.includes(item.id) && canManageRound(actor, roundProgram, [item.id])).map((item) => ({ value: item.id, label: unitLabel(item) }))} value={round.unitIds} onChange={(unitIds) => setRound({ ...round, unitIds })} />
                </Field>
              )}
              {roundProgram.kind === "credit_bank" && (
                <Field label="รายวิชาที่เปิด (ไม่เลือก = ทุกรายวิชา)" wide group>
                  <Checks options={data.subjects.filter((item) => item.programId === roundProgram.id).map((item) => ({ value: item.id, label: subjectLabel(item) }))} value={round.subjectIds} onChange={(subjectIds) => setRound({ ...round, subjectIds })} />
                </Field>
              )}
              <Field label="เอกสารที่รอบนี้บังคับเพิ่ม" wide group>
                <Checks options={ROUND_OPTIONAL_DOCUMENTS.map((value) => ({ value, label: DOCUMENT_TYPES[value] }))} value={round.documents} onChange={(documents) => setRound({ ...round, documents })} />
              </Field>
            </Editor>
          )}
          <Table
            head={["รอบ", "หลักสูตร", "สถาบัน/หน่วยงาน", "ค่าธรรมเนียม", "สถานะ", ""]}
            rows={roundsShown.map((item) => [
              <span key="l"><span className="font-medium">{item.label}</span>{item.opensAt || item.closesAt ? <span className="block text-xs text-muted-foreground">{item.opensAt ?? "…"} ถึง {item.closesAt ?? "…"}</span> : null}</span>,
              programName(item.programId),
              <span key="u" className="text-xs">{item.unitIds.length === 0 ? "—" : `${item.unitIds.length} แห่ง`}</span>,
              item.fee === undefined ? <span key="f" className="text-xs text-muted-foreground">ยังไม่กำหนด</span> : `${item.fee.toLocaleString("th-TH")} บาท`,
              <Badge key="s" variant={item.status === "open" ? "success" : item.status === "closed" ? "neutral" : "warning"}>{roundStatusLabel[item.status]}</Badge>,
              canEditRound(item) ? (
                <span key="a" className="flex flex-wrap gap-1">
                  <Button size="sm" variant="outline" onClick={() => setRound(item)}>แก้ไข</Button>
                  {item.status !== "open" && <Button size="sm" onClick={() => void commit("เปิดรอบแล้ว", (current) => setRoundStatus(current, item.id, "open", actor, at()), () => {})}>เปิดรอบ</Button>}
                  {item.status === "open" && <Button size="sm" variant="outline" onClick={() => void commit("ปิดรอบแล้ว", (current) => setRoundStatus(current, item.id, "closed", actor, at()), () => {})}>ปิดรอบ</Button>}
                </span>
              ) : <span key="a" className="text-xs text-muted-foreground">ดูอย่างเดียว</span>,
            ])}
          />
        </TabsContent>

        <TabsContent value="programs" className="space-y-4">
          <div className="flex flex-wrap items-end gap-2">
            <Field label="ประเภทหลักสูตร">
              <select className={selectClass} value={kindFilter} onChange={(event) => setKindFilter(event.target.value as typeof kindFilter)}>
                <option value="all">ทั้งหมด</option>
                {(Object.keys(programKindMeta) as ProgramKind[]).map((kind) => <option key={kind} value={kind}>{programKindMeta[kind].label}</option>)}
              </select>
            </Field>
            {canEdit && !program && <Button size="sm" onClick={() => setProgram({ id: newId("program"), collegeCode: data.colleges[0]?.code ?? "", kind: "cpe", titleTh: "", unitIds: [], active: true })}>เพิ่มหลักสูตร</Button>}
          </div>
          {program && (
            <Editor title="หลักสูตร" onCancel={() => setProgram(null)} onSave={() => void commit("บันทึกหลักสูตรแล้ว", (current) => saveProgram(current, program, actor, at()), () => setProgram(null))}>
              <Field label="ชื่อหลักสูตร (ไทย)" wide><Input value={program.titleTh} onChange={(event) => setProgram({ ...program, titleTh: event.target.value })} /></Field>
              <Field label="วิทยาลัย">
                <select className={selectClass} value={program.collegeCode} onChange={(event) => setProgram({ ...program, collegeCode: event.target.value })}>{data.colleges.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select>
              </Field>
              <Field label="ประเภทหลักสูตร">
                <select className={selectClass} value={program.kind} disabled={data.programs.some((item) => item.id === program.id)} onChange={(event) => setProgram({ ...program, kind: event.target.value as ProgramKind, unitIds: [] })}>
                  {(Object.keys(programKindMeta) as ProgramKind[]).map((kind) => <option key={kind} value={kind}>{programKindMeta[kind].label}</option>)}
                </select>
              </Field>
              {programKindMeta[program.kind].unitRole && (
                <Field label={programKindMeta[program.kind].unitRole === "responsible" ? "หน่วยงานที่รับผิดชอบ (CPE)" : "สถาบันฝึกอบรม"} wide group>
                  <Checks options={data.units.filter((item) => item.roles.includes(programKindMeta[program.kind].unitRole!)).map((item) => ({ value: item.id, label: unitLabel(item) }))} value={program.unitIds} onChange={(unitIds) => setProgram({ ...program, unitIds })} />
                </Field>
              )}
              <Field label="สถานะ" group><label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" aria-label="ใช้งานหลักสูตรนี้" checked={program.active} onChange={(event) => setProgram({ ...program, active: event.target.checked })} /> ใช้งาน</label></Field>
            </Editor>
          )}
          <Table
            head={["หลักสูตร", "ประเภท", "วิทยาลัย", "สถาบัน/หน่วยงาน", "สถานะ", ""]}
            rows={programsShown.map((item) => [
              <span key="t" className="font-medium">{item.code ? <span className="mr-2 font-mono text-xs text-primary">{item.code}</span> : null}{item.titleTh}</span>,
              programKindMeta[item.kind].short,
              collegeName(item.collegeCode),
              <span key="u" className="text-xs">{item.unitIds.map((id) => data.units.find((u) => u.id === id)?.code ?? id).join(", ") || "—"}</span>,
              <ActiveBadge key="a" active={item.active} />,
              canEdit ? <Button key="e" size="sm" variant="outline" onClick={() => setProgram(item)}>แก้ไข</Button> : null,
            ])}
          />
        </TabsContent>

        <TabsContent value="subjects" className="space-y-4">
          <p className="text-sm text-muted-foreground">รายวิชาย่อยผูกกับหลักสูตรวุฒิบัตร 4 ปีระบบ Credit Bank เท่านั้น ผู้สมัครจะเห็นหลักสูตรใหญ่ก่อนแล้วจึงเลือกรายวิชา</p>
          {pendingAdvancedCourses().map((item) => (
            <p key={item.id} role="note" className="rounded-xl border border-warning-border bg-warning-soft p-3 text-xs text-warning-on-soft">
              รอยืนยันหลักสูตรของรายวิชา “{item.titleTh}”: {item.todo} ขณะนี้ยังไม่ได้นำเข้ารายวิชาและไม่เปิดรับสมัครแบบ CPE
            </p>
          ))}
          <div className="text-xs text-muted-foreground">
            <p>อ้างอิงไฟล์หลักสูตร (ใช้รหัสจากไฟล์เฉพาะเมื่อวิทยาลัย หลักสูตรแม่ และชื่อรายวิชาตรงกันแน่นอน และทุกไฟล์ให้รหัสเดียวกัน):</p>
            <ul className="list-inside list-disc">
              {[curriculumData, shortCourseSubjectData].map((file) => (
                <li key={file.source}>{file.source} <span className="font-mono">SHA-256 {file.sourceSha256 ?? "—"}</span></li>
              ))}
            </ul>
          </div>
          {publishedCreditBankProposals(proposals).length > 0 && (
            <section aria-label="หลักสูตรที่เสนอแบบ Credit Bank รอผูกเป็นรายวิชา" className="rounded-2xl border border-warning-border bg-warning-soft/40 p-4 text-xs">
              <p className="mb-1 text-sm font-semibold">หลักสูตรที่อนุมัติแบบสะสม Credit Bank ได้ — ยังไม่แสดงในหน้าสมัคร</p>
              <p className="mb-2">CPE เปิดได้เฉพาะหลักสูตรไม่ต่อยอด · เพิ่มหลักสูตรเหล่านี้เป็นรายวิชาย่อยของวุฒิบัตร Credit Bank ของวิทยาลัยก่อน</p>
              <ul className="list-inside list-disc">
                {publishedCreditBankProposals(proposals).map((proposal) => <li key={proposal.id}>{proposal.details.titleTh} · {proposal.details.collegeCode}</li>)}
              </ul>
            </section>
          )}
          {pendingReviews.length > 0 && (
            <section aria-label="รายวิชารอตรวจสอบกับไฟล์หลักสูตร" className="rounded-2xl border border-warning-border bg-warning-soft/40 p-4">
              <p className="mb-1 text-sm font-semibold">รอตรวจสอบ {pendingReviews.length} รายการ — เทียบข้อมูลกับไฟล์ Excel ไม่แน่ชัด จึงยังไม่ใช้รหัสจากไฟล์</p>
              <p className="mb-2 text-xs">รายการเหล่านี้<strong>ไม่แสดงในหน้าสมัคร</strong>จนกว่าเจ้าหน้าที่ราชวิทยาลัยจะอนุญาต (ใช้รหัส/ชื่อในระบบตามที่เห็น — แก้รหัสภายหลังต้องอนุญาตใหม่)</p>
              <ul className="divide-y divide-border text-xs">
                {pendingReviews.map((review) => (
                  <li key={review.subjectId} className="py-1.5">
                    <span className="font-medium">{subjectTitle(review.subjectId)?.code || "รอกำหนดรหัส"} · {subjectTitle(review.subjectId)?.titleTh}</span>
                    <span className="text-muted-foreground"> ({programName(subjectTitle(review.subjectId)?.programId ?? "")})</span>
                    <span className="block">{review.reason}</span>
                    {canRounds && subjectTitle(review.subjectId) && (() => {
                      const item = subjectTitle(review.subjectId)!;
                      const open = item.openToApplicants?.code === item.code;
                      return (
                        <Button size="sm" variant="outline" className="my-1" onClick={() => void commit(open ? "ยกเลิกการอนุญาตรายวิชาแล้ว" : "อนุญาตให้ผู้สมัครเลือกรายวิชาแล้ว", (current) => setSubjectOpenToApplicants(current, item.id, !open, actor, at()), () => undefined)}>
                          {open ? `ยกเลิกการอนุญาต (อนุญาตโดย ${item.openToApplicants!.by})` : "อนุญาตให้ผู้สมัครเลือก (ใช้รหัสในระบบ)"}
                        </Button>
                      );
                    })()}
                    {review.candidates.length > 0 && (
                      <ul className="ml-4 list-disc text-muted-foreground">
                        {review.candidates.map((candidate) => <li key={`${candidate.source}:${candidate.code}`}>candidate: {candidate.code ?? "ไม่มีรหัส"} · {candidate.titleTh} <span className="italic">({candidate.source})</span></li>)}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {canEdit && !subject && <Button size="sm" onClick={() => setSubject({ id: newId("subject"), programId: data.programs.find((item) => item.kind === "credit_bank")?.id ?? "", code: "", titleTh: "", active: true })}>เพิ่มรายวิชา</Button>}
          {subject && (
            <Editor title="รายวิชาย่อย" onCancel={() => setSubject(null)} onSave={() => void commit("บันทึกรายวิชาแล้ว", (current) => saveSubject(current, subject, actor, at()), () => setSubject(null))}>
              <Field label="หลักสูตรวุฒิบัตร Credit Bank" wide>
                <select className={selectClass} value={subject.programId} onChange={(event) => setSubject({ ...subject, programId: event.target.value })}>{data.programs.filter((item) => item.kind === "credit_bank").map((item) => <option key={item.id} value={item.id}>{item.titleTh} · {item.collegeCode}</option>)}</select>
              </Field>
              <Field label="รหัสวิชา"><Input value={subject.code} onChange={(event) => setSubject({ ...subject, code: event.target.value })} /></Field>
              <Field label="หน่วยกิต"><Input type="number" min={0} value={subject.credits ?? ""} onChange={(event) => setSubject({ ...subject, credits: event.target.value === "" ? undefined : Number(event.target.value) })} /></Field>
              <Field label="ชื่อรายวิชา" wide><Input value={subject.titleTh} onChange={(event) => setSubject({ ...subject, titleTh: event.target.value })} /></Field>
              <Field label="สถานะ" group><label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" aria-label="ใช้งานรายวิชานี้" checked={subject.active} onChange={(event) => setSubject({ ...subject, active: event.target.checked })} /> ใช้งาน</label></Field>
            </Editor>
          )}
          <Table
            head={["รหัสวิชา", "รายวิชา", "หลักสูตรใหญ่", "เทียบไฟล์หลักสูตร", "สถานะ", ""]}
            rows={data.subjects.map((item) => [
              <span key="c" className="font-mono text-xs">{item.code || "รอกำหนดรหัส"}</span>, item.titleTh, programName(item.programId),
              <ReviewBadge key="r" review={reviews.get(item.id)} openToApplicants={item.openToApplicants?.code === item.code} />,
              <ActiveBadge key="a" active={item.active} />,
              canEdit ? <Button key="e" size="sm" variant="outline" onClick={() => setSubject(item)}>แก้ไข</Button> : null,
            ])}
          />
        </TabsContent>

        <TabsContent value="units" className="space-y-4">
          {canEdit && !unit && <Button size="sm" onClick={() => setUnit({ id: newId("unit"), code: "", name: "", roles: ["training"], collegeCodes: [], active: true })}>เพิ่มสถาบัน / หน่วยงาน</Button>}
          {unit && (
            <Editor title="สถาบันฝึกอบรม / หน่วยงานรับผิดชอบ" onCancel={() => setUnit(null)} onSave={() => void commit("บันทึกสถาบัน/หน่วยงานแล้ว", (current) => saveUnit(current, unit, actor, at()), () => setUnit(null))}>
              <Field label="รหัสสถาบัน"><Input value={unit.code} onChange={(event) => setUnit({ ...unit, code: event.target.value })} /></Field>
              <Field label="ชื่อ"><Input value={unit.name} onChange={(event) => setUnit({ ...unit, name: event.target.value })} /></Field>
              <Field label="บทบาท" group><Checks options={[{ value: "training" as const, label: "สถาบันฝึกอบรม (สอบคัดเลือก / Credit Bank)" }, { value: "responsible" as const, label: "หน่วยงานรับผิดชอบ (CPE)" }]} value={unit.roles} onChange={(roles) => setUnit({ ...unit, roles })} /></Field>
              <Field label="วิทยาลัย" group><Checks options={data.colleges.map((item) => ({ value: item.code, label: item.name }))} value={unit.collegeCodes} onChange={(collegeCodes) => setUnit({ ...unit, collegeCodes })} /></Field>
              <Field label="สถานะ" group><label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" aria-label="ใช้งานสถาบัน/หน่วยงานนี้" checked={unit.active} onChange={(event) => setUnit({ ...unit, active: event.target.checked })} /> ใช้งาน</label></Field>
              <Field label="ข้อมูลชั่วคราว" group><label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" aria-label="เป็นข้อมูลชั่วคราว (ใช้แทนสถาบันจริงไปก่อน)" checked={Boolean(unit.provisional)} onChange={(event) => setUnit({ ...unit, provisional: event.target.checked })} /> ใช้แทนสถาบันจริงไปก่อน (เอาออกเมื่อเป็นสถาบันจริง)</label></Field>
            </Editor>
          )}
          <Table
            head={["รหัส", "ชื่อ", "บทบาท", "วิทยาลัย", "สถานะ", ""]}
            rows={data.units.map((item) => [
              <span key="c" className="font-mono text-xs">{item.code}</span>,
              <span key="n">{item.name}{item.provisional && <Badge variant="outline" className="ml-2 border-warning-border bg-warning-soft text-warning-on-soft">ข้อมูลชั่วคราว</Badge>}</span>,
              item.roles.map((role) => (role === "training" ? "สถาบันฝึกอบรม" : "หน่วยงานรับผิดชอบ")).join(", "),
              <span key="cc" className="text-xs">{item.collegeCodes.join(", ")}</span>, <ActiveBadge key="a" active={item.active} />,
              canEdit ? <Button key="e" size="sm" variant="outline" onClick={() => setUnit(item)}>แก้ไข</Button> : null,
            ])}
          />
        </TabsContent>

        <TabsContent value="colleges" className="space-y-4">
          {canEdit && !college && <Button size="sm" onClick={() => setCollege({ code: "", abbreviation: "", name: "", active: true })}>เพิ่มวิทยาลัย</Button>}
          {college && (
            <Editor title="วิทยาลัย" onCancel={() => setCollege(null)} onSave={() => void commit("บันทึกวิทยาลัยแล้ว", (current) => saveCollege(current, college, actor, at()), () => setCollege(null))}>
              <Field label="รหัสวิทยาลัย (ใช้อ้างอิงในระบบ)"><Input value={college.code} disabled={data.colleges.some((item) => item.code === college.code)} onChange={(event) => setCollege({ ...college, code: event.target.value })} /></Field>
              <Field label="อักษรย่อภาษาอังกฤษ"><Input value={college.abbreviation} onChange={(event) => setCollege({ ...college, abbreviation: event.target.value })} /></Field>
              <Field label="ชื่อวิทยาลัย" wide><Input value={college.name} onChange={(event) => setCollege({ ...college, name: event.target.value })} /></Field>
              <Field label="สถานะ" group><label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" aria-label="ใช้งานวิทยาลัยนี้" checked={college.active} onChange={(event) => setCollege({ ...college, active: event.target.checked })} /> ใช้งาน</label></Field>
            </Editor>
          )}
          <Table
            head={["รหัส", "อักษรย่อ", "ชื่อวิทยาลัย", "สถานะ", ""]}
            rows={data.colleges.map((item) => [
              item.code, item.abbreviation, item.name, <ActiveBadge key="a" active={item.active} />,
              canEdit ? <Button key="e" size="sm" variant="outline" onClick={() => setCollege(item)}>แก้ไข</Button> : null,
            ])}
          />
        </TabsContent>

        <TabsContent value="audit">
          <Table
            head={["เวลา", "ผู้ดำเนินการ", "การกระทำ", "รายการ", "หมายเหตุ"]}
            rows={[...data.audit].reverse().map((item) => [
              new Date(item.at).toLocaleString("th-TH"), `${item.actorName} (${item.actorRole})`, item.action, <span key="t" className="font-mono text-xs">{item.target}</span>, item.note ?? "—",
            ])}
          />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
