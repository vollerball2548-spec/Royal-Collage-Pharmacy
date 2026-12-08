"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { councilRegistry, type RegistryLookup } from "@/data/council/registry";
import { createDraftApplication, type OfferingRef, type StudyTrack } from "@/domain/applications/catalog";
import { isLicenseUsable, licenseStatusLabel } from "@/domain/applications/model";
import {
  applicantCatalog,
  programKindMeta,
  programLabel,
  subjectLabel,
  unitLabel,
  withPublishedCourses,
  type Program,
  type ProgramKind,
} from "@/domain/master-data/model";
import { payeeFor, RESIDENCY_TUITION_PER_TERM, trainingGuideFor } from "@/domain/training/guide";
import { demoFee } from "@/domain/applications/demo-fees";
import { TrainingGuide } from "@/roles/shared/forms/TrainingGuide";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { programOfferings } from "@/roles/shared/features/admissions/program-offerings";
import { useMasterData } from "@/roles/shared/features/master-data/use-master-data";
import { useMockDb } from "@/providers/mock-db-provider";
import { useShortCourseProposals } from "@/roles/shared/features/short-course-proposals/store";
import { publishedCpeCourses } from "@/roles/shared/features/short-course-proposals/model";
import { subjectsOpenToApplicants } from "@/domain/master-data/seed";
import { useApplicationActor, useApplications } from "@/roles/shared/forms/use-applications";
import { applicationFlowLabels } from "@/domain/applications/flow";
import { ApplySteps, SearchPicker } from "./SearchPicker";
import { ChoiceCard, Icon, NavButton, Panel, StudentHeader, StudentPage } from "./StudentUI";

/** study = หลักสูตรระยะสั้น (4 เดือน), diploma = หลักสูตรชั้นสูง (1 ปี), board = หลักสูตรวุฒิบัตรฯ (4 ปี) ตามสไลด์ · entrance = ลิงก์เดิม (1 ปี + 4 ปี) */
export type ApplyMode = "study" | "diploma" | "board" | "entrance" | "approval";

const MODE_META: Readonly<Record<ApplyMode, { eyebrow: string; title: string; description: string }>> = {
  study: { eyebrow: "หลักสูตรระยะสั้น · 4 เดือน", title: "หลักสูตรฝึกอบรมระยะสั้น (หลักสูตร 4 เดือน)", description: "สะสมหน่วยกิต CPE และ Credit Bank — เลือกวิทยาลัยที่เปิดฝึกอบรม รูปแบบการฝึกอบรม หลักสูตร และสถาบันฝึกอบรม" },
  diploma: { eyebrow: "ประกาศนียบัตรชั้นสูง · 1 ปี", title: "หลักสูตรประกาศนียบัตรวิชาชีพเภสัชกรรมชั้นสูง (หลักสูตร 1 ปี)", description: "วิทยาลัยเภสัชบำบัด (สาขาเภสัชบำบัด) และสถาบันฝึกอบรม 6 แห่ง — สมัครสอบคัดเลือกเพื่อเข้ารับการฝึกอบรม" },
  board: { eyebrow: "วุฒิบัตร · 4 ปี", title: "หลักสูตรวุฒิบัตรแสดงความรู้ ความชำนาญฯ (หลักสูตร 4 ปี)", description: "ฝึกอบรมเต็มเวลา 4 ปี (Residency Program) และระบบคลังหน่วยกิต (Credit Bank)" },
  entrance: { eyebrow: "สอบคัดเลือก", title: "สมัครสอบคัดเลือกเพื่อเข้ารับการฝึกอบรม", description: "หลักสูตรชั้นสูง (1 ปี) และหลักสูตรวุฒิบัตรฯ (4 ปี) แบบฝึกอบรมเต็มเวลา (Residency Program) — เลือกสถาบันฝึกอบรมและรอบสอบคัดเลือก" },
  approval: { eyebrow: "สอบขอหนังสืออนุมัติ", title: "สมัครสอบเพื่อขอหนังสืออนุมัติ", description: "สอบเพื่อขอหนังสืออนุมัติแสดงความรู้ความชำนาญ (แยกจากการสอบประเมินผลระหว่างการฝึกอบรมของหลักสูตร 1 ปี / 4 ปี)" },
};

const KINDS_BY_MODE: Readonly<Record<ApplyMode, readonly ProgramKind[]>> = {
  study: ["cpe", "credit_bank"],
  diploma: ["higher_diploma"],
  board: ["residency", "credit_bank"],
  entrance: ["higher_diploma", "residency"],
  approval: ["approval_exam"],
};

/** คำอธิบายรูปแบบการฝึกอบรม ตามสไลด์ */
const KIND_CHOICE: Readonly<Record<ProgramKind, { title: string; description: string }>> = {
  cpe: { title: "การศึกษาต่อเนื่อง (CPE)", description: "ฝึกอบรมเพื่อสะสมหน่วยกิตสำหรับต่ออายุใบอนุญาตประกอบวิชาชีพเภสัชกรรม" },
  credit_bank: { title: "คลังหน่วยกิต (Credit Bank)", description: "สะสมหน่วยกิตในหลักสูตรระยะสั้น (4.5 เดือน) จำนวน 4 หลักสูตร และทำโครงงานให้ครบตามโครงสร้างวุฒิบัตรฯ (4 ปี)" },
  higher_diploma: { title: "หลักสูตรชั้นสูง (1 ปี)", description: "ประกาศนียบัตรวิชาชีพเภสัชกรรมชั้นสูง สาขาเภสัชบำบัด" },
  residency: { title: "หลักสูตรฝึกอบรมเฉพาะทาง (Residency Program)", description: "ฝึกอบรมเต็มเวลา 4 ปี ณ สถาบันฝึกอบรม" },
  approval_exam: { title: "สอบเพื่อขอหนังสืออนุมัติ", description: "" },
};

/** หน้าที่แสดงวิทยาลัยครบทุกแห่งตามสไลด์ (ชั้นสูง 1 ปีมีเฉพาะเภสัชบำบัด) */
const LIST_ALL_COLLEGES: readonly ApplyMode[] = ["study", "board"];

/** โหมดที่มีรูปแบบเดียวไม่ต้องให้เลือกรูปแบบ */
const singleKind = (mode: ApplyMode) => (KINDS_BY_MODE[mode].length === 1 ? KINDS_BY_MODE[mode][0] : null);

/** ชื่อเส้นทางแบบสั้นในกล่องสรุป */
const MODE_SHORT: Readonly<Record<ApplyMode, string>> = {
  study: "เรียน · หลักสูตร 4 เดือน",
  diploma: "สอบคัดเลือก · หลักสูตรชั้นสูง 1 ปี",
  board: "หลักสูตรวุฒิบัตรฯ 4 ปี",
  entrance: "สอบคัดเลือก · หลักสูตร 1 ปี / 4 ปี",
  approval: "สอบเพื่อขอหนังสืออนุมัติ",
};

/** shortcut: ค่าขึ้นทะเบียนสมาชิกวิสามัญเป็นตัวเลขจำลองสำหรับนำเสนอ — เปลี่ยนเมื่อราชวิทยาลัยประกาศอัตรา */
const DEMO_MEMBERSHIP_FEE = "1,000 บาท / 5 ปี";

function SummaryRow({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={value ? "mt-0.5 text-sm font-medium" : "mt-0.5 text-sm text-muted-foreground"}>{value ?? "ยังไม่ได้เลือก"}</dd>
    </div>
  );
}


function newId() {
  return `APP-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 36 ** 2).toString(36).toUpperCase()}`;
}

/** ใช้ข้อมูลหลักสูตรเดิม (ค่าธรรมเนียม/Short Course id) เมื่อ id ตรงกัน */
function offeringRef(program: Program): OfferingRef {
  const legacy = programOfferings.find((item) => item.id === program.id);
  return { ...legacy, id: program.id, titleTh: program.titleTh, collegeCode: program.collegeCode as OfferingRef["collegeCode"], creditBankEligible: program.kind === "credit_bank" };
}

export default function ApplyWizard({ mode }: { mode: ApplyMode }) {
  const router = useRouter();
  const actor = useApplicationActor();
  const { settings } = useMockDb();
  const { applications, save } = useApplications();
  const { data } = useMasterData();
  const { proposals } = useShortCourseProposals();
  const meta = MODE_META[mode];

  const catalog = useMemo(() => {
    if (!data) return null;
    // รายวิชา pending review ไม่เปิดให้เลือก เว้นแต่เจ้าหน้าที่ราชวิทยาลัยอนุญาต
    return applicantCatalog(withPublishedCourses(data, publishedCpeCourses(proposals)), new Date().toISOString(), settings.admissionOpen, subjectsOpenToApplicants(data));
  }, [data, proposals, settings.admissionOpen]);

  const [collegeCode, setCollegeCode] = useState<string | null>(null);
  const [kind, setKind] = useState<ProgramKind | null>(singleKind(mode));
  const [programId, setProgramId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [roundId, setRoundId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!catalog) return <StudentPage><Panel><p role="status" className="text-sm text-muted-foreground">กำลังโหลดหลักสูตรที่เปิดรับ…</p></Panel></StudentPage>;

  const modePrograms = catalog.programs.filter((program) => KINDS_BY_MODE[mode].includes(program.kind));
  const openColleges = new Set(catalog.colleges.filter((college) => modePrograms.some((program) => program.collegeCode === college.code)).map((college) => college.code));
  // สไลด์ 4 และ 12 แสดงวิทยาลัยครบทุกแห่งในหลักสูตรระยะสั้นและวุฒิบัตรฯ — วิทยาลัยที่ยังไม่มีรอบเปิดแสดงแต่เลือกไม่ได้
  const colleges = (LIST_ALL_COLLEGES.includes(mode) ? data?.colleges.filter((college) => college.active) ?? [] : catalog.colleges).filter((college) => LIST_ALL_COLLEGES.includes(mode) || openColleges.has(college.code));
  const kinds = KINDS_BY_MODE[mode].filter((item) => modePrograms.some((program) => program.kind === item && program.collegeCode === collegeCode));
  const programs = modePrograms.filter((program) => program.collegeCode === collegeCode && program.kind === kind);
  const program = programs.find((item) => item.id === programId) ?? (programs.length === 1 ? programs[0] : undefined);
  const programRounds = program ? catalog.rounds.filter((round) => round.programId === program.id) : [];
  const unitRole = kind ? programKindMeta[kind].unitRole : undefined;
  const subjects = kind === "credit_bank" ? [...new Map(programRounds.flatMap((round) => catalog.subjects(round)).map((subject) => [subject.id, subject])).values()] : [];
  const subject = subjects.find((item) => item.id === subjectId);
  const roundsForSubject = kind === "credit_bank" ? programRounds.filter((round) => subject && catalog.subjects(round).some((item) => item.id === subject.id)) : programRounds;
  const units = unitRole ? catalog.units([...new Set(roundsForSubject.flatMap((round) => round.unitIds))]) : [];
  const unit = units.find((item) => item.id === unitId);
  const rounds = unitRole ? roundsForSubject.filter((round) => unit && round.unitIds.includes(unit.id)) : roundsForSubject;
  const round = rounds.find((item) => item.id === roundId) ?? (rounds.length === 1 ? rounds[0] : undefined);
  const selectionReady = Boolean(program && round && (!unitRole || unit) && (kind !== "credit_bank" || subject));

  const resetFrom = (level: "college" | "kind" | "program" | "subject" | "unit") => {
    if (level === "college") setKind(singleKind(mode));
    if (level === "college" || level === "kind") setProgramId(null);
    if (level !== "unit") setUnitId("");
    if (level === "college" || level === "kind" || level === "program") setSubjectId("");
    setRoundId(null);
  };

  const confirm = async () => {
    if (!actor || !program || !round) return;
    // ประเภทใบสมัคร (workflow) ตามรูปแบบหลักสูตร — หลักสูตร 4 ปีมีทั้งสอบคัดเลือก (Residency) และสมัครตรง (Credit Bank)
    const applicationKind = programKindMeta[program.kind].application;
    const existing = applications.find((item) => item.applicantId === actor.userId && item.offeringId === program.id && item.status === "draft" && (item.subject?.id ?? "") === (subject?.id ?? ""));
    if (existing) {
      toast.info("มีใบสมัครที่กรอกค้างไว้ของหลักสูตรนี้ — เปิดใบเดิมให้");
      router.push(`/member/applications/${existing.id}`);
      return;
    }
    setBusy(true);
    // ไม่ให้ผู้สมัครกรอกเลข ภ. เอง — ดึงข้อมูลและสถานะใบอนุญาตจากทะเบียนสภาฯ ด้วยเลขของบัญชีที่เข้าสู่ระบบ
    let found: Extract<RegistryLookup, { status: "found" }>;
    try {
      const lookup = await councilRegistry.lookup(currentApplicantProfile().license.licenseNumber);
      if (lookup.status !== "found") throw new Error("ไม่พบข้อมูลของบัญชีนี้ในทะเบียนสภาเภสัชกรรม กรุณาติดต่อสภาเภสัชกรรม");
      if (!isLicenseUsable(lookup.verification)) throw new Error(`ใบอนุญาตไม่อยู่ในสถานะใช้งานได้ (${licenseStatusLabel[lookup.verification.licenseStatus]}) ไม่สามารถสมัครได้ กรุณาติดต่อสภาเภสัชกรรม`);
      found = lookup;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "เชื่อมต่อระบบทะเบียนสภาเภสัชกรรมไม่สำเร็จ");
      setBusy(false);
      return;
    }
    const track: StudyTrack | undefined = applicationKind === "study" ? (program.kind === "credit_bank" ? "credit_bank" : "cpe") : undefined;
    const application = createDraftApplication({
      id: newId(),
      kind: applicationKind,
      offering: offeringRef(program),
      profile: found.profile,
      actor,
      at: new Date().toISOString(),
      ...(unit ? { institution: { id: unit.id, name: unit.name, code: unit.code } } : {}),
      round: { id: round.id, label: round.label, fee: round.fee, documents: round.documents },
      ...(track ? { track } : {}),
      ...(subject ? { subject: { id: subject.id, code: subject.code, titleTh: subject.titleTh, ...(subject.credits !== undefined ? { credits: subject.credits } : {}) } } : {}),
      councilVerification: found.verification,
    });
    if (await save(application)) router.push(`/member/applications/${application.id}`);
    else {
      toast.error("บันทึกใบสมัครไม่สำเร็จ");
      setBusy(false);
    }
  };

  // รายการที่ต้องเลือกในขั้นที่ 1 (เปลี่ยนตามรูปแบบ เช่น Credit Bank ต้องเลือกรายวิชาเพิ่ม)
  const checklist = [
    { label: "วิทยาลัย", done: Boolean(collegeCode) },
    ...(!singleKind(mode) ? [{ label: "รูปแบบการฝึกอบรม", done: Boolean(kind) }] : []),
    { label: "หลักสูตร", done: Boolean(program) },
    ...(kind === "credit_bank" ? [{ label: "รายวิชาที่สะสมหน่วยกิต", done: Boolean(subject) }] : []),
    ...(!kind || unitRole ? [{ label: unitRole === "responsible" ? "หน่วยงานที่รับผิดชอบ" : "สถาบันฝึกอบรม", done: Boolean(unit) }] : []),
    { label: kind && programKindMeta[kind].application !== "study" ? "รอบสอบคัดเลือก" : "รอบรับสมัคร", done: Boolean(round) },
  ];
  const flow = kind ? applicationFlowLabels(programKindMeta[kind].application, kind === "credit_bank") : [];

  const applicationKind = kind ? programKindMeta[kind].application : undefined;
  // ค่าสมัคร/ค่าคอร์สจากรอบ ถ้ารอบยังไม่กำหนดใช้อัตราตัวอย่างเดียวกับหน้าชำระเงิน
  const fee = round && applicationKind ? round.fee ?? demoFee({ kind: applicationKind, ...(subject ? { subject: { id: subject.id, code: subject.code, titleTh: subject.titleTh, ...(subject.credits !== undefined ? { credits: subject.credits } : {}) } } : {}) }, "application") : undefined;
  const feeIsDemo = round?.fee === undefined;
  const payee = program && applicationKind ? payeeFor({ kind: applicationKind, offeringId: program.id, ...(unit ? { institutionName: unit.name } : {}) }, "application_fee") : undefined;

  let step = 0;
  const heading = (title: string) => <h3 className="mb-4 text-lg font-semibold">{++step}. {title}</h3>;

  return (
    <StudentPage>
      <StudentHeader
        eyebrow={meta.eyebrow}
        title={meta.title}
        description={meta.description}
        action={<NavButton href={mode === "approval" ? "/member/apply" : "/member/apply/training"} outline><Icon name="arrow_back" className="text-base" /> {mode === "approval" ? "เปลี่ยนเส้นทาง" : "เลือกหลักสูตรอื่น"}</NavButton>}
      />
      <ApplySteps current={1} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
      <Panel className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">ขั้นที่ 1 เลือกหลักสูตร</p>
          <p className="text-sm text-muted-foreground" aria-live="polite">เลือกแล้ว {checklist.filter((item) => item.done).length} จาก {checklist.length} รายการ</p>
        </div>
        <ol className="flex flex-wrap gap-2">
          {checklist.map((item, index) => (
            <li key={item.label} className={item.done ? "rounded-full border border-success-border bg-success-soft px-3 py-1 text-xs text-success-on-soft" : "rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"}>
              {item.done ? "✓" : index + 1}. {item.label}
            </li>
          ))}
        </ol>
      </Panel>

      <Panel>
        {heading("เลือกวิทยาลัยที่เปิดฝึกอบรม")}
        {openColleges.size === 0 ? <p className="text-sm text-muted-foreground">ขณะนี้ยังไม่มีหลักสูตรที่เปิดรับสมัคร กรุณารอประกาศเปิดรับรอบใหม่ หรือกด “เลือกหลักสูตรอื่น” เพื่อดูเส้นทางอื่น</p> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {colleges.map((college) => (
              <ChoiceCard key={college.code} selected={collegeCode === college.code} disabled={!openColleges.has(college.code)} onClick={() => { setCollegeCode(college.code); resetFrom("college"); }}>
                <p className="text-xs font-medium tracking-wider text-primary">{college.abbreviation}</p>
                <h4 className="mt-1 pr-6 text-sm font-medium leading-relaxed">{college.name}</h4>
                {!openColleges.has(college.code) ? <p className="mt-1 text-xs text-muted-foreground">ยังไม่เปิดรับสมัคร</p> : null}
              </ChoiceCard>
            ))}
          </div>
        )}
      </Panel>

      {collegeCode && !singleKind(mode) && (
        <Panel>
          {heading("เลือกรูปแบบการฝึกอบรม")}
          <div className="grid gap-4 md:grid-cols-2">
            {KINDS_BY_MODE[mode].map((item) => (
              <ChoiceCard key={item} selected={kind === item} disabled={!kinds.includes(item)} onClick={() => { setKind(item); resetFrom("kind"); }}>
                <h4 className="pr-6 font-semibold">{KIND_CHOICE[item].title}</h4>
                <p className="mt-1 text-sm text-muted-foreground">{KIND_CHOICE[item].description}</p>
                {!kinds.includes(item) ? <p className="mt-2 text-xs text-muted-foreground">วิทยาลัยนี้ยังไม่เปิดรูปแบบนี้</p> : null}
              </ChoiceCard>
            ))}
          </div>
        </Panel>
      )}

      {kind && collegeCode && programs.length > 0 ? (
        <Panel>
          {/* ข้อ 3: ขั้นตอนการฝึกอบรมอยู่ก่อนช่องเลือกหลักสูตรในหัวข้อเดียวกัน */}
          {heading(mode === "approval" && programs.length === 1 ? "ขั้นตอนการสมัคร" : kind === "credit_bank" ? "หลักสูตรวุฒิบัตรฯ (4 ปี) ที่สะสมหน่วยกิต" : "เลือกหลักสูตร")}
          <div className="rounded-xl border border-border bg-surface-container-low/60 p-4">
            <p className="text-sm font-semibold">ขั้นตอนการสมัครและการฝึกอบรม · มีทั้งหมด {flow.length} ขั้นตอน</p>
            <ol className="mt-2 flex flex-wrap gap-2">
              {flow.map((label, index) => (
                <li key={label} className="flex items-center gap-2 rounded-full border border-brand-border bg-card px-3 py-1 text-xs">
                  <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">{index + 1}</span>{label}
                </li>
              ))}
            </ol>
            {trainingGuideFor(kind, collegeCode) ? <div className="mt-4 border-t border-border pt-4"><TrainingGuide sections={trainingGuideFor(kind, collegeCode)!} /></div> : null}
          </div>
          {mode !== "approval" || programs.length > 1 ? (
            <div className="mt-5">
              <SearchPicker
                id="apply-program"
                label="ค้นหาหลักสูตร (ชื่อหรือรหัสหลักสูตร)"
                placeholder="พิมพ์ชื่อหรือรหัส เช่น มะเร็ง หรือ CPhT-SC-01"
                items={programs.map((item) => ({ id: item.id, code: item.code, title: item.titleTh, subtitle: item.titleEn }))}
                value={program?.id}
                onChange={(id) => { setProgramId(id); resetFrom("program"); }}
              />
            </div>
          ) : null}
        </Panel>
      ) : null}

      {program && kind === "credit_bank" && (
        <Panel>
          {heading("เลือกหลักสูตรระยะสั้นที่สะสมหน่วยกิต")}
          <SearchPicker
            id="apply-subject"
            label="ค้นหาหลักสูตรระยะสั้น / รายวิชา (ชื่อหรือรหัสวิชา)"
            placeholder="พิมพ์ชื่อหรือรหัสวิชา"
            items={subjects.map((item) => ({ id: item.id, code: item.code.trim() || "รอกำหนดรหัส", title: item.titleTh, ...(item.credits ? { subtitle: `${item.credits} หน่วยกิต` } : {}) }))}
            value={subjectId}
            onChange={(id) => { setSubjectId(id); resetFrom("subject"); }}
          />
        </Panel>
      )}

      {program && unitRole && (kind !== "credit_bank" || subject) && (
        <Panel>
          {heading(unitRole === "responsible" ? "เลือกหน่วยงานที่รับผิดชอบ" : "เลือกสถาบันฝึกอบรม")}
          <SearchPicker
            id="apply-unit"
            label={unitRole === "responsible" ? "ค้นหาหน่วยงาน (ชื่อหรือรหัส)" : "ค้นหาสถาบันฝึกอบรม (ชื่อหรือรหัสสถาบัน)"}
            placeholder="พิมพ์ชื่อหรือรหัส"
            items={units.map((item) => ({ id: item.id, code: item.code, title: item.name }))}
            value={unitId}
            onChange={(id) => { setUnitId(id); resetFrom("unit"); }}
          />
        </Panel>
      )}

      {program && (!unitRole || unit) && rounds.length > 0 && (
        <Panel>
          {heading(kind && programKindMeta[kind].application === "study" ? "เลือกรอบรับสมัคร" : "เลือกรอบสอบคัดเลือก")}
          <div className="grid gap-3">
            {rounds.map((item) => (
              <ChoiceCard key={item.id} selected={round?.id === item.id} onClick={() => setRoundId(item.id)}>
                <p className="pr-6 text-sm font-medium">{item.label}</p>
                {item.closesAt ? <p className="mt-1 text-xs text-muted-foreground">ปิดรับสมัคร {new Date(item.closesAt).toLocaleDateString("th-TH", { dateStyle: "long" })}</p> : null}
                {item.fee !== undefined ? <p className="mt-1 text-xs text-muted-foreground">ค่าสมัคร {item.fee.toLocaleString("th-TH")} บาท</p> : null}
              </ChoiceCard>
            ))}
          </div>
        </Panel>
      )}

      <Panel className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm">
          {selectionReady && program ? <>
            <p className="font-semibold">{programLabel(program)}</p>
            <p className="text-xs text-muted-foreground">{[subject ? subjectLabel(subject) : null, unit ? unitLabel(unit) : null, round?.label, round?.fee !== undefined ? `ค่าสมัคร ${round.fee.toLocaleString("th-TH")} บาท` : null].filter(Boolean).join(" · ")}</p>
          </> : <p className="text-muted-foreground">เลือกให้ครบทุกข้อด้านบนแล้วกด “ถัดไป”</p>}
        </div>
        <Button className="h-11 gap-2 rounded-xl px-6" disabled={!selectionReady || busy || !actor} onClick={() => void confirm()}>
          ถัดไป: กรอกใบสมัคร <Icon name="arrow_forward" className="text-base" />
        </Button>
      </Panel>
      </div>

      <aside aria-label="สรุปการสมัคร" className="lg:sticky lg:top-24">
        <Panel>
          <div className="mb-4 flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-on-soft"><Icon name="receipt_long" /></span>
            <h3 className="font-semibold">สรุปการสมัคร</h3>
          </div>
          <dl className="space-y-3">
            <SummaryRow label="เส้นทาง" value={MODE_SHORT[mode]} />
            <SummaryRow label="วิทยาลัย" value={colleges.find((item) => item.code === collegeCode)?.name} />
            <SummaryRow label="หลักสูตร" value={program ? programLabel(program) : undefined} />
            {kind === "credit_bank" ? <SummaryRow label="รายวิชาที่สะสมหน่วยกิต" value={subject ? subjectLabel(subject) : undefined} /> : null}
            {!kind || unitRole ? <SummaryRow label={unitRole === "responsible" ? "หน่วยงานที่รับผิดชอบ" : "สถาบันฝึกอบรม"} value={unit ? unitLabel(unit) : undefined} /> : null}
            <SummaryRow label={applicationKind && applicationKind !== "study" ? "รอบสอบคัดเลือก" : "รอบรับสมัคร"} value={round?.label} />
            <div>
              <dt className="text-xs text-muted-foreground">รูปแบบหลักสูตร</dt>
              <dd className="mt-1"><span className="rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand-on-soft">{kind ? KIND_CHOICE[kind].title : "ยังไม่ได้เลือก"}</span></dd>
            </div>
          </dl>
          <div className="mt-5 rounded-xl border border-brand-border bg-brand-soft/40 p-4">
            <p className="text-xs text-muted-foreground">{applicationKind === "study" ? "ค่าคอร์สเรียน" : "ค่าสมัครสอบ"}</p>
            <p className="mt-1 text-2xl font-bold text-brand">{fee !== undefined ? <>{fee.toLocaleString("th-TH")} <span className="text-sm font-semibold">บาท</span></> : <span className="text-base font-medium text-muted-foreground">เลือกรอบเพื่อดูยอด</span>}</p>
            {fee !== undefined ? <p className="mt-2 text-xs text-muted-foreground">{feeIsDemo ? "ยอดจำลอง · " : ""}ไม่รวมค่าสมาชิก</p> : null}
            {fee !== undefined ? <p className="text-xs text-muted-foreground">{payee ?? "ช่องทางชำระตามประกาศราชวิทยาลัย"}</p> : null}
            {kind === "residency" ? <p className="mt-2 text-xs text-muted-foreground">ค่าฝึกอบรม {RESIDENCY_TUITION_PER_TERM.toLocaleString("th-TH")} บาท / ภาคการศึกษา (ชำระหลังผ่านการคัดเลือก)</p> : null}
          </div>
          {mode === "study" ? (
            <div className="mt-4">
              <p className="text-sm font-semibold">ค่าขึ้นทะเบียนสมาชิกวิสามัญ</p>
              <p className="mt-1 text-sm">{DEMO_MEMBERSHIP_FEE}</p>
              <p className="text-xs text-muted-foreground">ชำระแยก เฉพาะสมาชิกใหม่ (ยอดจำลอง)</p>
            </div>
          ) : null}
        </Panel>
      </aside>
      </div>
    </StudentPage>
  );
}
