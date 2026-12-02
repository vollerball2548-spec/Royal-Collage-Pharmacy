import { COLLEGE_OPTIONS } from "@/roles/shared/data/college-directory";
import { feesFor } from "@/domain/applications/catalog";
import {
  creditBankSubjectsFor,
  programOfferings,
  subjectKey,
  trainingInstitutionsFor,
  type ProgramOffering,
} from "@/roles/shared/features/admissions/program-offerings";
import { courseCatalog, courseInstitutions, type ShortCourseDefinition } from "@/roles/shared/features/courses/course-catalog";
import { ORGANISATION_LIST } from "@/roles/shared/features/roles/access-model";
import { curriculumData, curriculumPrograms, shortCourseSubjectData } from "@/roles/shared/data/curriculum";
import { CERTIFIED_EXTERNAL_UNITS, CERTIFIED_SHORT_COURSES, certifiedUnitIds } from "./certified-short-courses";
import { applyImportedCodes, normalizeTitle, reviewSubjectsAgainstCurriculum } from "./curriculum-import";
import type { MasterData, Program, ProgramKind, Round, Subject, Unit } from "./model";

/**
 * ข้อมูลตั้งต้นจากแหล่งเดิมในระบบ (แบบฟอร์มกลาง ถังหลักสูตร Excel และ courseCatalog)
 * id หลักสูตรและรอบคงรูปแบบเดิม เพื่อให้ใบสมัครที่สร้างไว้แล้วยังผูกได้
 */

const collegeOfOrg = (orgId: string | undefined) => ORGANISATION_LIST.find((org) => org.id === orgId && org.kind === "college")?.code;

/** หน่วยงานผู้รับผิดชอบหลักสูตรของวิทยาลัย — แบบฟอร์ม Credit Bank ให้ "ลงทะเบียนไปยังผู้รับผิดชอบหลักสูตร" */
const collegeOfficeId = (code: string) => `unit:college-office:${code}`;

/** Short Course แบบ "ต่อยอด" = รายวิชาย่อยของวุฒิบัตร Credit Bank ไม่ใช่ CPE */
const isAdvancedShortCourse = (offering: ProgramOffering) => offering.type === "short_course" && offering.group === "credit_bank";

/** รุ่นของข้อมูลตั้งต้น — เพิ่มเมื่อ seed เปลี่ยนจนข้อมูลที่บันทึกไว้ต้อง migrate (ดู migrate.ts) */
export const MASTER_SEED_REVISION = 7;

/** รายวิชาที่ใช้เป็นข้อมูลทางการในหน้าสมัครได้: ไม่ pending review หรือเจ้าหน้าที่ราชวิทยาลัยอนุญาตด้วยรหัสปัจจุบันแล้ว */
export function subjectsOpenToApplicants(data: Pick<MasterData, "subjects" | "programs">): Set<string> {
  const pending = new Set(reviewAgainstReferenceFiles(data.subjects, data.programs).filter((review) => review.status === "pending").map((review) => review.subjectId));
  return new Set(data.subjects.filter((subject) => !pending.has(subject.id) || subject.openToApplicants?.code === subject.code).map((subject) => subject.id));
}

/** เทียบรายวิชากับไฟล์อ้างอิงทั้งสองไฟล์ของราชวิทยาลัย — ใช้ร่วมกันทั้ง seed, migration และหน้า Master Data */
export function reviewAgainstReferenceFiles(subjects: readonly Subject[], programs: readonly Program[]) {
  return reviewSubjectsAgainstCurriculum(subjects, programs, curriculumPrograms, [shortCourseSubjectData], { source: curriculumData.source, sourceSha256: curriculumData.sourceSha256 });
}

/** id หลักสูตร Short Course ต่อยอดทั้งหมด (ใช้ตอน migrate ข้อมูลรุ่นเก่าที่เคยจัดเป็น CPE) */
export const ADVANCED_SHORT_COURSE_IDS: readonly string[] = programOfferings.filter(isAdvancedShortCourse).map((offering) => offering.id);

/**
 * Short Course ต่อยอดของวิทยาลัยที่หลักสูตรวุฒิบัตรเป็น Residency (ไม่ใช่ Credit Bank) — ตามไฟล์
 * "21-8-69 Pharmacy_Curriculum_Courses.xlsx": Residency = วภท., CPPM · Credit Bank = วภช., CPAT, CIPT, สมุนไพร, วคบท.
 * ไม่สร้างหลักสูตรแม่ Credit Bank ให้เอง ไม่ย้ายไปเป็นรายวิชา Credit Bank และไม่นำกลับไปเป็น CPE
 * TODO(business): วภท. เป็นหลักสูตร Residency — รอราชวิทยาลัยยืนยันว่ารายวิชาต่อยอดของ วภท. จะผูกกับหลักสูตรใด
 */
export function pendingAdvancedCourses(): { id: string; collegeCode: string; titleTh: string; todo: string }[] {
  const creditBankColleges = new Set(programOfferings.filter((offering) => kindOf(offering) === "credit_bank").map((offering) => offering.collegeCode));
  return programOfferings
    .filter((offering) => isAdvancedShortCourse(offering) && !creditBankColleges.has(offering.collegeCode))
    .map((offering) => ({
      id: offering.id,
      collegeCode: offering.collegeCode,
      titleTh: offering.titleTh,
      todo: `${offering.collegeCode} เป็นหลักสูตร Residency ไม่ใช่ Credit Bank — รอราชวิทยาลัยยืนยันว่ารายวิชาต่อยอดนี้จะผูกกับหลักสูตรใด`,
    }));
}

function kindOf(offering: ProgramOffering): ProgramKind {
  if (offering.type === "short_course") return "cpe";
  if (offering.type === "approval_exam") return "approval_exam";
  if (offering.type === "advanced_program") return "higher_diploma";
  return offering.group === "credit_bank" ? "credit_bank" : "residency";
}

function cpeUnitIds(offering: ProgramOffering): string[] {
  const course = courseCatalog.find((item): item is ShortCourseDefinition => item.kind === "short_course" && item.id === offering.shortCourseId);
  const codes: string[] = (course?.availableInstitutionIds ?? []).map((id) => courseInstitutions[id as keyof typeof courseInstitutions]?.code);
  return ORGANISATION_LIST.filter((org) => org.kind === "institution" && codes.includes(org.code)).map((org) => org.id);
}

const KIND_CODE: Readonly<Record<ProgramKind, string>> = { cpe: "SC", credit_bank: "CB", higher_diploma: "HGD", residency: "RES", approval_exam: "APV" };

/**
 * รหัสหลักสูตรที่ระบบตั้ง: <ชื่อย่อวิทยาลัย>-<รูปแบบ>[-ลำดับ] เช่น CPhT-SC-01, CPAT-CB, CPhT-RES
 * หลักสูตรระยะสั้นตามประกาศรับรองได้ลำดับก่อนหลักสูตรตัวอย่าง
 */
export function withProgramCodes(programs: readonly Program[]): Program[] {
  const counters = new Map<string, number>();
  const abbreviation = (code: string) => COLLEGE_OPTIONS.find((college) => college.value === code)?.abbreviation ?? code;
  const order = [...programs].sort((a, b) => Number(!a.id.startsWith("cpe:")) - Number(!b.id.startsWith("cpe:")));
  const codes = new Map(order.map((program) => {
    const prefix = `${abbreviation(program.collegeCode)}-${KIND_CODE[program.kind]}`;
    if (program.kind !== "cpe") return [program.id, prefix] as const;
    const next = (counters.get(prefix) ?? 0) + 1;
    counters.set(prefix, next);
    return [program.id, `${prefix}-${String(next).padStart(2, "0")}`] as const;
  }));
  return programs.map((program) => (program.code ? program : { ...program, code: codes.get(program.id) }));
}

/** รายวิชาที่ใหญ่กว่านี้เป็นโครงงาน/วิจัย/ฝึกเต็มเวลา ไม่ใช่หลักสูตรระยะสั้นที่สมัครทีละรายวิชา */
const PROJECT_MIN_CREDITS = 24;

/**
 * รายวิชาย่อย Credit Bank จากไฟล์ "หลักสูตรระยะสั้น (ในหลักสูตรวุฒิบัตร).xlsx" ที่ยังไม่มีในระบบ
 * (ข้ามรายวิชาที่ชื่อหรือรหัสตรงกับรายวิชาเดิม — รายวิชาเดิมที่ยังรอตรวจคงสถานะเดิม)
 */
export function shortCourseFileSubjects(programs: readonly Program[], existing: readonly Subject[]): Subject[] {
  return shortCourseSubjectData.colleges.flatMap((college) => {
    const parent = programs.find((program) => program.kind === "credit_bank" && program.collegeCode === college.collegeCode);
    if (!parent) return [];
    const siblings = existing.filter((subject) => subject.programId === parent.id);
    const taken = (code: string, title: string) => siblings.some((subject) => normalizeTitle(subject.titleTh) === normalizeTitle(title) || (subject.code.trim() && subject.code.replace(/\s+/g, "") === code.replace(/\s+/g, "")));
    return college.subjects
      .filter((item) => (item.credits ?? 0) < PROJECT_MIN_CREDITS && !taken(item.code, item.titleTh))
      .map((item): Subject => ({
        id: `subject:${parent.id}:file:${item.code}`,
        programId: parent.id,
        code: item.code,
        titleTh: item.titleTh,
        ...(item.credits ? { credits: item.credits } : {}),
        active: true,
        codeSource: { files: [{ file: shortCourseSubjectData.source, sha256: shortCourseSubjectData.sourceSha256 }] },
      }));
  });
}

export function seedMasterData(): MasterData {
  const programs: Program[] = programOfferings.filter((offering) => !isAdvancedShortCourse(offering)).map((offering): Program => {
    const kind = kindOf(offering);
    const unitIds = kind === "cpe" ? cpeUnitIds(offering)
      : kind === "credit_bank" ? [collegeOfficeId(offering.collegeCode)]
      : kind === "approval_exam" ? []
      : trainingInstitutionsFor(offering).map((org) => org.id);
    return { id: offering.id, collegeCode: offering.collegeCode, kind, titleTh: offering.titleTh, ...(offering.titleEn ? { titleEn: offering.titleEn } : {}), unitIds, active: true };
  }).concat(CERTIFIED_SHORT_COURSES.map((course): Program => ({
    // หลักสูตร CPE ที่สภาฯ ประกาศรับรอง (certified-short-courses.ts)
    id: course.id, collegeCode: course.collegeCode, kind: "cpe", titleTh: course.titleTh, titleEn: course.titleEn, unitIds: certifiedUnitIds(course), active: true,
  })));
  const collegesUsing = (unitId: string) => [...new Set(programs.filter((program) => program.unitIds.includes(unitId)).map((program) => program.collegeCode))];

  const units: Unit[] = [
    ...ORGANISATION_LIST.filter((org) => org.kind === "institution").map((org): Unit => {
      const used = programs.filter((program) => program.unitIds.includes(org.id));
      const roles: Unit["roles"] = ["training"];
      if (used.some((program) => program.kind === "cpe")) roles.push("responsible");
      const collegeCodes = [...new Set([collegeOfOrg(org.parentId), ...used.map((program) => program.collegeCode)].filter((code): code is string => Boolean(code)))];
      return { id: org.id, code: org.code, name: org.name, roles, collegeCodes, active: true };
    }),
    // TODO(business): สถาบันฝึกอบรมจริงของหลักสูตร Credit Bank แต่ละวิทยาลัยยังไม่มีในแบบฟอร์ม — ใช้ผู้รับผิดชอบหลักสูตรของวิทยาลัยไปก่อน
    ...COLLEGE_OPTIONS.map((college): Unit => ({
      id: collegeOfficeId(college.value),
      code: `${college.abbreviation}-OFFICE`,
      name: `ผู้รับผิดชอบหลักสูตร ${college.name}`,
      roles: ["training", "responsible"],
      collegeCodes: [college.value],
      active: true,
      provisional: true,
    })),
    ...CERTIFIED_EXTERNAL_UNITS.map((unit): Unit => ({ ...unit, roles: ["responsible"], collegeCodes: collegesUsing(unit.id), active: true })),
  ];

  const subjects: Subject[] = programOfferings
    .filter((offering) => kindOf(offering) === "credit_bank")
    .flatMap((offering) => creditBankSubjectsFor(offering).map((subject) => ({
      id: `subject:${offering.id}:${subjectKey(subject)}`,
      programId: offering.id,
      code: subject.code ?? "",
      titleTh: subject.titleTh,
      active: true,
    })))
    .concat(programOfferings.filter(isAdvancedShortCourse).flatMap((offering): Subject[] => {
      const parent = programs.find((program) => program.kind === "credit_bank" && program.collegeCode === offering.collegeCode);
      // TODO(business): วภท. เป็น Residency ไม่มีหลักสูตรแม่ Credit Bank — รอราชวิทยาลัยยืนยัน (ดู pendingAdvancedCourses())
      if (!parent) return [];
      // รหัสเติมจากไฟล์ Excel เมื่อชื่อตรงแน่นอนเท่านั้น (applyImportedCodes) — ไม่ตรงจะเป็น pending review
      return [{ id: `subject:${parent.id}:${offering.id}`, programId: parent.id, code: "", titleTh: offering.titleTh, ...(offering.credits !== undefined ? { credits: offering.credits } : {}), active: true }];
    }));

  const rounds: Round[] = programs
    .filter((program) => program.kind === "approval_exam" || program.unitIds.length > 0)
    .map((program) => {
      const offering = programOfferings.find((item) => item.id === program.id);
      const kind = program.kind === "approval_exam" ? "approval_exam" : program.kind === "cpe" || program.kind === "credit_bank" ? "study" : "entrance_exam";
      return {
        id: `round:${program.id}:2570-1`,
        programId: program.id,
        label: "รอบรับสมัคร ปีการศึกษา 2570 (ข้อมูลตัวอย่าง)",
        status: "open",
        unitIds: [...program.unitIds],
        subjectIds: [],
        // หลักสูตร CPE ตามประกาศยังไม่มีอัตราค่าลงทะเบียน — เจ้าหน้าที่กำหนดในรอบ
        ...(offering && feesFor(kind, offering).application !== undefined ? { fee: feesFor(kind, offering).application } : {}),
        documents: [],
      };
    });

  const withFileSubjects = [...subjects, ...shortCourseFileSubjects(programs, subjects)];

  return {
    version: 1,
    seedRevision: MASTER_SEED_REVISION,
    colleges: COLLEGE_OPTIONS.map((college) => ({ code: college.value, abbreviation: college.abbreviation, name: college.name, active: true })),
    units,
    programs: withProgramCodes(programs),
    // รหัสรายวิชาจริงจากไฟล์ Excel เฉพาะรายการที่ mapping ได้แน่นอน (ดู curriculum-import.ts)
    subjects: applyImportedCodes(withFileSubjects, reviewAgainstReferenceFiles(withFileSubjects, programs)),
    rounds,
    audit: [],
  };
}
