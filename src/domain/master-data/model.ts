import { ORGANISATION_LIST, type SystemRole } from "@/roles/shared/features/roles/access-model";

/**
 * Master Data — ต้นทางของการสมัครเรียนและสมัครสอบทั้งหมด
 * วิทยาลัย → หลักสูตร (ประเภท) → รายวิชาย่อย (เฉพาะ Credit Bank) → สถาบัน/หน่วยงาน → รอบเปิดรับ
 * ไฟล์นี้ไม่มี React หรือ browser API — ย้ายไปฝั่ง API ได้ทั้งไฟล์
 */

/** ประเภทหลักสูตรที่ผู้สมัครเลือกได้ */
export type ProgramKind = "cpe" | "credit_bank" | "higher_diploma" | "residency" | "approval_exam";

export const programKindMeta: Readonly<Record<ProgramKind, { label: string; short: string; application: "study" | "entrance_exam" | "approval_exam"; unitRole?: UnitRole }>> = {
  cpe: { label: "หลักสูตรระยะสั้น (4 เดือน) แบบ CPE", short: "CPE", application: "study", unitRole: "responsible" },
  credit_bank: { label: "หลักสูตรวุฒิบัตรฯ (4 ปี) ระบบ Credit Bank", short: "Credit Bank", application: "study", unitRole: "training" },
  higher_diploma: { label: "หลักสูตรประกาศนียบัตรวิชาชีพเภสัชกรรมชั้นสูง (หลักสูตร 1 ปี)", short: "ชั้นสูง 1 ปี", application: "entrance_exam", unitRole: "training" },
  residency: { label: "หลักสูตรวุฒิบัตรฯ (4 ปี) Residency Program", short: "Residency", application: "entrance_exam", unitRole: "training" },
  approval_exam: { label: "สอบเพื่อขอหนังสืออนุมัติ", short: "หนังสืออนุมัติ", application: "approval_exam" },
};

/** training = สถาบันฝึกอบรม (สอบคัดเลือก/Credit Bank); responsible = หน่วยงานรับผิดชอบ (CPE) */
export type UnitRole = "training" | "responsible";

export interface College {
  code: string;
  abbreviation: string;
  name: string;
  active: boolean;
}

export interface Unit {
  id: string;
  /** รหัสสถาบัน/หน่วยงาน แสดงคู่กับชื่อใน dropdown */
  code: string;
  name: string;
  roles: UnitRole[];
  collegeCodes: string[];
  active: boolean;
  /**
   * ข้อมูลชั่วคราว (placeholder) เช่น "ผู้รับผิดชอบหลักสูตร" ที่ใช้แทนสถาบันฝึกอบรม Credit Bank จริง
   * เติมสถาบันจริงได้โดยเพิ่ม Unit ใหม่แล้วผูกกับหลักสูตร/รอบ — ใบสมัครเก่าเก็บชื่อ/รหัสสถาบันไว้ในตัวเองจึงไม่ต้องย้ายข้อมูล
   */
  provisional?: boolean;
}

export interface Program {
  /** คงรูปแบบ id เดิม (short:/board:/advanced:/approval:) เพื่อให้ใบสมัครเดิมยังเปิดได้ */
  id: string;
  /** รหัสหลักสูตร — ระบบตั้งให้ (ประกาศ/แบบฟอร์มไม่มีรหัสหลักสูตร) เจ้าหน้าที่แก้ได้ */
  code?: string;
  collegeCode: string;
  kind: ProgramKind;
  titleTh: string;
  titleEn?: string;
  /** สถาบันฝึกอบรม (1 ปี/4 ปี/Credit Bank) หรือหน่วยงานรับผิดชอบ (CPE) */
  unitIds: string[];
  active: boolean;
}

/** รายวิชาย่อยของวุฒิบัตร 4 ปีระบบ Credit Bank */
/** แหล่งของรหัสที่ระบบเติมจากไฟล์ Excel (ชื่อไฟล์ + SHA-256) — ไม่มี = เจ้าหน้าที่/แบบฟอร์มเดิมกำหนด */
export interface SubjectCodeSource {
  files: { file: string; sha256?: string }[];
}

export interface Subject {
  id: string;
  programId: string;
  code: string;
  titleTh: string;
  credits?: number;
  active: boolean;
  codeSource?: SubjectCodeSource;
  /**
   * เจ้าหน้าที่ราชวิทยาลัยอนุญาตให้ผู้สมัครเลือกรายวิชาที่ยัง pending review (ใช้รหัส/ชื่อในระบบตามที่เห็น)
   * ไม่มี = รายวิชา pending จะไม่แสดงในหน้าสมัคร
   */
  openToApplicants?: { by: string; at: string; code: string };
}

export type RoundStatus = "draft" | "open" | "closed";

export const roundStatusLabel: Readonly<Record<RoundStatus, string>> = {
  draft: "ร่าง (ยังไม่เปิด)",
  open: "เปิดรับสมัคร",
  closed: "ปิดรับสมัคร",
};

/** เอกสารที่รอบรับสมัครเลือกเปิดเพิ่มได้ (ช่องอื่นกำหนดตามแบบฟอร์ม) */
export const ROUND_OPTIONAL_DOCUMENTS = ["recommendation", "transcript", "cv", "patient_care_500h"] as const;
export type RoundOptionalDocument = (typeof ROUND_OPTIONAL_DOCUMENTS)[number];

export interface Round {
  id: string;
  programId: string;
  label: string;
  status: RoundStatus;
  /** สถาบัน/หน่วยงานที่เปิดในรอบนี้ (ต้องอยู่ในหลักสูตร) — ว่างได้เฉพาะสอบหนังสืออนุมัติ */
  unitIds: string[];
  /** Credit Bank: รายวิชาที่เปิดในรอบนี้ — ว่าง = ทุกรายวิชาของหลักสูตร */
  subjectIds: string[];
  opensAt?: string;
  closesAt?: string;
  /** ค่าสมัคร/ค่าลงทะเบียน — undefined = ยังไม่มีอัตราในประกาศ (เจ้าหน้าที่กำหนดในใบสมัครก่อนเปิดชำระ) */
  fee?: number;
  /** จำนวนรับ — ใช้หลังบ้านเท่านั้น ไม่แสดงในหน้าสมัคร */
  capacity?: number;
  /** เอกสารเพิ่มเติมที่รอบนี้บังคับ เช่น Recommendation */
  documents: RoundOptionalDocument[];
}

export interface MasterAuditEntry {
  at: string;
  actorId: string;
  actorName: string;
  /** "system" = การปรับรุ่นข้อมูลอัตโนมัติ */
  actorRole: SystemRole | "system";
  action: string;
  target: string;
  note?: string;
}

export interface MasterData {
  version: 1;
  /** รุ่นของ seed ที่ข้อมูลนี้สร้าง/migrate มา — ไม่มี = รุ่น 1 (ก่อนย้าย Short Course ต่อยอด) */
  seedRevision?: number;
  colleges: College[];
  units: Unit[];
  programs: Program[];
  subjects: Subject[];
  rounds: Round[];
  audit: MasterAuditEntry[];
}

export interface MasterActor {
  userId: string;
  userName: string;
  role: SystemRole;
  /** องค์กรที่สังกัด — ใช้ตัดสินสิทธิ์เปิดรอบของเจ้าหน้าที่วิทยาลัย/สถาบัน */
  organisationId?: string;
}

// ─── สิทธิ์ ─────────────────────────────────────────────────────────────────

/** วิทยาลัย สถาบัน หลักสูตร รายวิชา: Super Admin และเจ้าหน้าที่ราชวิทยาลัย */
export function canManageMasterData(role: SystemRole | undefined) {
  return role === "super_admin" || role === "royal_college_staff";
}

/** เปิด/ปิดรอบได้ทุกหลักสูตร: เจ้าหน้าที่ราชวิทยาลัยเท่านั้น (วิทยาลัย/สถาบันดู canManageRound) */
export function canManageRounds(role: SystemRole | undefined) {
  return role === "royal_college_staff";
}

/**
 * ประกาศรับสมัคร (Flowchart วิทยาลัย ข้อ 1.1): วิทยาลัยเปิดรอบของหลักสูตรตนได้ทุกประเภท
 * สถาบันเปิดได้เฉพาะหลักสูตรระยะสั้น และเฉพาะรอบที่มีสถาบันตนแห่งเดียว
 */
export function canManageRound(actor: MasterActor, program: Program | undefined, unitIds?: readonly string[]) {
  if (canManageRounds(actor.role)) return true;
  const scope = ORGANISATION_LIST.find((organisation) => organisation.id === actor.organisationId);
  if (actor.role !== "institution_admin" || !scope || !program) return false;
  if (scope.kind === "college") return program.collegeCode === scope.code;
  return scope.kind === "institution" && program.kind === "cpe" && program.unitIds.includes(scope.id)
    && (!unitIds || unitIds.every((id) => id === scope.id));
}

// ─── ตรวจความถูกต้อง ──────────────────────────────────────────────────────────

const CODE_PATTERN = /^\S.{0,39}$/;

export function validateCollege(data: MasterData, college: College, isNew: boolean): string[] {
  const errors: string[] = [];
  if (!college.code.trim() || !CODE_PATTERN.test(college.code.trim())) errors.push("กรุณาระบุรหัสวิทยาลัย");
  if (!college.name.trim()) errors.push("กรุณาระบุชื่อวิทยาลัย");
  if (isNew && data.colleges.some((item) => item.code === college.code.trim())) errors.push("รหัสวิทยาลัยซ้ำ");
  return errors;
}

export function validateUnit(data: MasterData, unit: Unit): string[] {
  const errors: string[] = [];
  if (!unit.code.trim()) errors.push("กรุณาระบุรหัสสถาบัน/หน่วยงาน");
  if (!unit.name.trim()) errors.push("กรุณาระบุชื่อสถาบัน/หน่วยงาน");
  if (unit.roles.length === 0) errors.push("เลือกบทบาทอย่างน้อย 1 อย่าง (สถาบันฝึกอบรม / หน่วยงานรับผิดชอบ)");
  if (unit.collegeCodes.length === 0) errors.push("เลือกวิทยาลัยอย่างน้อย 1 แห่ง");
  if (data.units.some((item) => item.id !== unit.id && item.code.trim() === unit.code.trim())) errors.push("รหัสสถาบัน/หน่วยงานซ้ำ");
  return errors;
}

export function validateProgram(data: MasterData, program: Program): string[] {
  const errors: string[] = [];
  if (!program.titleTh.trim()) errors.push("กรุณาระบุชื่อหลักสูตร");
  if (!data.colleges.some((college) => college.code === program.collegeCode)) errors.push("ไม่พบวิทยาลัยของหลักสูตร");
  const role = programKindMeta[program.kind].unitRole;
  for (const unitId of program.unitIds) {
    const unit = data.units.find((item) => item.id === unitId);
    if (!unit) errors.push(`ไม่พบสถาบัน/หน่วยงาน ${unitId}`);
    else if (role && !unit.roles.includes(role)) errors.push(`${unit.name} ไม่ได้เป็น${role === "training" ? "สถาบันฝึกอบรม" : "หน่วยงานรับผิดชอบ"}`);
  }
  if (program.kind === "approval_exam" && program.unitIds.length > 0) errors.push("การสอบเพื่อขอหนังสืออนุมัติไม่ต้องระบุสถาบันฝึกอบรม กรุณานำสถาบันที่เลือกออก");
  return errors;
}

export function validateSubject(data: MasterData, subject: Subject): string[] {
  const errors: string[] = [];
  const program = data.programs.find((item) => item.id === subject.programId);
  if (!program || program.kind !== "credit_bank") errors.push("รายวิชาย่อยต้องผูกกับหลักสูตรวุฒิบัตร 4 ปีระบบ Credit Bank");
  // รหัสว่างได้ชั่วคราว (บางวิทยาลัยยังไม่กำหนดรหัส) — แสดง "รอกำหนดรหัส"
  if (!subject.titleTh.trim()) errors.push("กรุณาระบุชื่อรายวิชา");
  if (subject.code.trim() && data.subjects.some((item) => item.id !== subject.id && item.programId === subject.programId && item.code.trim() === subject.code.trim())) errors.push("รหัสวิชาซ้ำในหลักสูตรเดียวกัน");
  if (subject.credits !== undefined && (!Number.isFinite(subject.credits) || subject.credits <= 0)) errors.push("หน่วยกิตต้องมากกว่า 0");
  return errors;
}

export function validateRound(data: MasterData, round: Round): string[] {
  const errors: string[] = [];
  const program = data.programs.find((item) => item.id === round.programId);
  if (!program) return ["ไม่พบหลักสูตรของรอบนี้"];
  if (!round.label.trim()) errors.push("กรุณาระบุชื่อรอบ");
  const needsUnit = programKindMeta[program.kind].unitRole !== undefined;
  if (needsUnit && round.unitIds.length === 0) {
    errors.push(program.kind === "cpe" ? "รอบ CPE ต้องระบุหน่วยงานที่รับผิดชอบ" : "รอบนี้ต้องระบุสถาบันฝึกอบรมอย่างน้อย 1 แห่ง");
  }
  if (!needsUnit && round.unitIds.length > 0) errors.push("รอบสอบเพื่อขอหนังสืออนุมัติไม่ต้องระบุสถาบัน กรุณานำสถาบันที่เลือกออก");
  for (const unitId of round.unitIds) {
    if (!program.unitIds.includes(unitId)) errors.push(`สถาบัน/หน่วยงาน ${unitId} ไม่อยู่ในหลักสูตรนี้`);
  }
  if (program.kind !== "credit_bank" && round.subjectIds.length > 0) errors.push("เลือกรายวิชาย่อยได้เฉพาะหลักสูตร Credit Bank");
  for (const subjectId of round.subjectIds) {
    if (!data.subjects.some((subject) => subject.id === subjectId && subject.programId === program.id)) errors.push(`รายวิชา ${subjectId} ไม่อยู่ในหลักสูตรนี้`);
  }
  if (round.opensAt && round.closesAt && Date.parse(round.opensAt) > Date.parse(round.closesAt)) errors.push("วันเปิดรับต้องไม่หลังวันปิดรับ");
  if (round.fee !== undefined && (!Number.isFinite(round.fee) || round.fee < 0)) errors.push("ค่าธรรมเนียมไม่ถูกต้อง");
  if (round.capacity !== undefined && (!Number.isInteger(round.capacity) || round.capacity < 1)) errors.push("จำนวนรับต้องเป็นจำนวนเต็มตั้งแต่ 1");
  return errors;
}

// ─── การแก้ไข (คืนข้อมูลใหม่ + audit) ──────────────────────────────────────────

function audit(actor: MasterActor, at: string, action: string, target: string, note?: string): MasterAuditEntry {
  return { at, actorId: actor.userId, actorName: actor.userName, actorRole: actor.role, action, target, ...(note ? { note } : {}) };
}

function guard(allowed: boolean, errors: string[]) {
  if (!allowed) throw new Error("ไม่มีสิทธิ์แก้ไขข้อมูลนี้");
  if (errors.length > 0) throw new Error(errors[0]);
}

function upsert<T>(list: readonly T[], item: T, key: (value: T) => string): T[] {
  return list.some((value) => key(value) === key(item)) ? list.map((value) => (key(value) === key(item) ? item : value)) : [...list, item];
}

export function saveCollege(data: MasterData, college: College, actor: MasterActor, at: string): MasterData {
  const isNew = !data.colleges.some((item) => item.code === college.code);
  const next = { ...college, code: college.code.trim(), name: college.name.trim(), abbreviation: college.abbreviation.trim() };
  guard(canManageMasterData(actor.role), validateCollege(data, next, isNew));
  return { ...data, colleges: upsert(data.colleges, next, (item) => item.code), audit: [...data.audit, audit(actor, at, isNew ? "college.create" : "college.update", next.code, next.active ? undefined : "ปิดใช้งาน")] };
}

export function saveUnit(data: MasterData, unit: Unit, actor: MasterActor, at: string): MasterData {
  const isNew = !data.units.some((item) => item.id === unit.id);
  guard(canManageMasterData(actor.role), validateUnit(data, unit));
  return { ...data, units: upsert(data.units, unit, (item) => item.id), audit: [...data.audit, audit(actor, at, isNew ? "unit.create" : "unit.update", unit.code)] };
}

export function saveProgram(data: MasterData, program: Program, actor: MasterActor, at: string): MasterData {
  const isNew = !data.programs.some((item) => item.id === program.id);
  guard(canManageMasterData(actor.role), validateProgram(data, program));
  return { ...data, programs: upsert(data.programs, program, (item) => item.id), audit: [...data.audit, audit(actor, at, isNew ? "program.create" : "program.update", program.id)] };
}

export function saveSubject(data: MasterData, input: Subject, actor: MasterActor, at: string): MasterData {
  const isNew = !data.subjects.some((item) => item.id === input.id);
  // แก้รหัสเอง → ไม่ใช่รหัสที่มาจากไฟล์ Excel อีกต่อไป
  const before = data.subjects.find((item) => item.id === input.id);
  const { codeSource, openToApplicants, ...rest } = input;
  // การอนุญาตผูกกับรหัสที่เจ้าหน้าที่เห็นตอนอนุญาต — แก้รหัสแล้วต้องอนุญาตใหม่
  const subject: Subject = {
    ...rest,
    ...(codeSource && before?.code === input.code ? { codeSource } : {}),
    ...(openToApplicants && openToApplicants.code === input.code ? { openToApplicants } : {}),
  };
  guard(canManageMasterData(actor.role), validateSubject(data, subject));
  return { ...data, subjects: upsert(data.subjects, subject, (item) => item.id), audit: [...data.audit, audit(actor, at, isNew ? "subject.create" : "subject.update", subject.code)] };
}

/** เปิด/ปิดให้ผู้สมัครเลือกรายวิชาที่ยัง pending review — เจ้าหน้าที่ราชวิทยาลัยเท่านั้น และบันทึก audit */
export function setSubjectOpenToApplicants(data: MasterData, subjectId: string, open: boolean, actor: MasterActor, at: string): MasterData {
  if (actor.role !== "royal_college_staff") throw new Error("เฉพาะเจ้าหน้าที่ราชวิทยาลัยที่อนุญาตรายวิชาให้ผู้สมัครเลือกได้");
  const subject = data.subjects.find((item) => item.id === subjectId);
  if (!subject) throw new Error("ไม่พบรายวิชา");
  const { openToApplicants: _previous, ...rest } = subject;
  void _previous;
  const next: Subject = open ? { ...rest, openToApplicants: { by: actor.userName, at, code: subject.code } } : rest;
  return {
    ...data,
    subjects: upsert(data.subjects, next, (item) => item.id),
    audit: [...data.audit, audit(actor, at, open ? "subject.open_to_applicants" : "subject.close_to_applicants", subject.id, `${subject.code || "ไม่มีรหัส"} ${subject.titleTh}`)],
  };
}

/** สร้าง/แก้รอบ — สถานะเปลี่ยนผ่าน setRoundStatus เท่านั้น เพื่อให้ audit การเปิด/ปิดชัดเจน */
export function saveRound(data: MasterData, round: Round, actor: MasterActor, at: string): MasterData {
  const current = data.rounds.find((item) => item.id === round.id);
  const next = { ...round, status: current?.status ?? "draft" };
  const programOf = (item: Round) => data.programs.find((program) => program.id === item.programId);
  const allowed = canManageRound(actor, programOf(next), next.unitIds) && (!current || canManageRound(actor, programOf(current), current.unitIds));
  guard(allowed, validateRound(data, next));
  return { ...data, rounds: upsert(data.rounds, next, (item) => item.id), audit: [...data.audit, audit(actor, at, current ? "round.update" : "round.create", round.id)] };
}

export function setRoundStatus(data: MasterData, roundId: string, status: RoundStatus, actor: MasterActor, at: string, note?: string): MasterData {
  const round = data.rounds.find((item) => item.id === roundId);
  if (!round) throw new Error("ไม่พบรอบนี้");
  guard(canManageRound(actor, data.programs.find((program) => program.id === round.programId), round.unitIds), status === "open" ? validateRound(data, round) : []);
  if (round.status === status) return data;
  if (status === "draft") throw new Error("รอบที่เปิดแล้วย้อนกลับเป็นร่างไม่ได้ ให้ปิดรอบแทน");
  return {
    ...data,
    rounds: data.rounds.map((item) => (item.id === roundId ? { ...item, status } : item)),
    audit: [...data.audit, audit(actor, at, status === "open" ? "round.open" : "round.close", roundId, note?.trim() || undefined)],
  };
}

// ─── มุมมองของผู้สมัคร (เฉพาะรายการ active) ────────────────────────────────────

export function isRoundOpen(round: Round, now: string) {
  if (round.status !== "open") return false;
  const time = Date.parse(now);
  if (round.opensAt && time < Date.parse(round.opensAt)) return false;
  if (round.closesAt && time > Date.parse(`${round.closesAt.slice(0, 10)}T23:59:59.999`)) return false;
  return true;
}

/** หลักสูตร สถาบัน และรอบที่ผู้สมัครเห็น — ซ่อนทุกอย่างที่ไม่ active หรือไม่มีรอบเปิด */
/**
 * usableSubjectIds = รายวิชาที่ใช้เป็นข้อมูลทางการได้ (ตรงกับไฟล์ หรือเจ้าหน้าที่อนุญาตแล้ว) — ไม่ส่ง = ใช้ทุกรายวิชาที่ active
 * หลักสูตร Credit Bank ที่ไม่เหลือรายวิชาให้เลือก จะไม่แสดงในหน้าสมัคร
 */
export function applicantCatalog(data: MasterData, now: string, admissionOpen = true, usableSubjectIds?: ReadonlySet<string>) {
  const colleges = new Set(data.colleges.filter((college) => college.active).map((college) => college.code));
  const units = new Map(data.units.filter((unit) => unit.active).map((unit) => [unit.id, unit]));
  const subjects = data.subjects.filter((subject) => subject.active && (!usableSubjectIds || usableSubjectIds.has(subject.id)));
  const subjectsOf = (round: Round) => subjects.filter((subject) => subject.programId === round.programId && (round.subjectIds.length === 0 || round.subjectIds.includes(subject.id)));
  const rounds = admissionOpen ? data.rounds
    .filter((round) => isRoundOpen(round, now))
    .map((round) => ({ ...round, unitIds: round.unitIds.filter((id) => units.has(id)) }))
    .filter((round) => {
      const program = data.programs.find((item) => item.id === round.programId);
      return Boolean(program?.active && colleges.has(program.collegeCode) && (programKindMeta[program.kind].unitRole === undefined || round.unitIds.length > 0)
        && (program.kind !== "credit_bank" || subjectsOf(round).length > 0));
    }) : [];
  const programs = data.programs.filter((program) => rounds.some((round) => round.programId === program.id));
  return {
    colleges: data.colleges.filter((college) => colleges.has(college.code) && programs.some((program) => program.collegeCode === college.code)),
    programs,
    rounds,
    units: (ids: readonly string[]) => ids.map((id) => units.get(id)).filter((unit): unit is Unit => Boolean(unit)),
    subjects: subjectsOf,
  };
}

/**
 * หลักสูตรจากคำขอเปิดหลักสูตรระยะสั้นที่เผยแพร่แล้ว → หลักสูตร CPE ในถังกลาง (คง workflow เดิม: เผยแพร่แล้วขึ้นหน้าสมัคร)
 * หน่วยงานที่รับผิดชอบ = หน่วยงานที่ยื่นคำขอ
 */
export function withPublishedCourses(
  data: MasterData,
  courses: readonly { id: string; collegeCode: string; titleTh: string; titleEn?: string; unitId: string; rounds: readonly { id: string; label: string; open: boolean }[] }[],
): MasterData {
  const programs = courses.map((course): Program => ({
    id: course.id, collegeCode: course.collegeCode, kind: "cpe", titleTh: course.titleTh, ...(course.titleEn ? { titleEn: course.titleEn } : {}), unitIds: [course.unitId], active: true,
  }));
  const rounds = courses.flatMap((course) => course.rounds.map((round): Round => ({
    id: round.id, programId: course.id, label: round.label, status: round.open ? "open" : "closed", unitIds: [course.unitId], subjectIds: [], documents: [],
  })));
  return {
    ...data,
    programs: [...data.programs.filter((program) => !programs.some((item) => item.id === program.id)), ...programs],
    rounds: [...data.rounds.filter((round) => !rounds.some((item) => item.id === round.id)), ...rounds],
  };
}

export function unitLabel(unit: Pick<Unit, "code" | "name" | "provisional">) {
  return `${unit.code} · ${unit.name}${unit.provisional ? " (ข้อมูลชั่วคราว)" : ""}`;
}

export function programLabel(program: Pick<Program, "code" | "titleTh">) {
  return program.code ? `${program.code} · ${program.titleTh}` : program.titleTh;
}

export function subjectLabel(subject: Pick<Subject, "code" | "titleTh">) {
  return `${subject.code.trim() || "รอกำหนดรหัส"} · ${subject.titleTh}`;
}
