import { hasResourceScope, ORGANISATIONS, ORGANISATION_LIST, type OrganisationKind } from "@/roles/shared/features/roles/access-model";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";
import { resolvePresidentSessionAssignment, type RoleAssignment } from "@/roles/shared/features/roles/role-assignment";

import {
  GRADE_CODES,
  GradeReportError,
  type CreateGradeReportInput,
  type GradeReport,
  type GradeReportAction,
  type GradeReportAnnouncement,
} from "./model";

export interface GradeReportAuthority {
  readonly session: PortalSession | null;
  readonly assignments: readonly RoleAssignment[];
  readonly now: Date;
}

interface GradeReportAccess {
  readonly role: PortalSession["role"];
  readonly organisationId: string;
  readonly organisationKind: OrganisationKind;
}

/** ตรวจวาระประธานจากข้อมูลล่าสุดเสมอ — ไม่เชื่อบทบาทในหน่วยความจำอย่างเดียว */
function getAccess({ session, assignments, now }: GradeReportAuthority): GradeReportAccess | null {
  if (!session?.userId.trim() || !session.displayName.trim()) return null;
  const organisation = ORGANISATION_LIST.find(({ id }) => id === session.organisation.id);
  if (!organisation || organisation.kind !== session.organisation.kind) return null;
  if (session.role === "president") {
    const active = resolvePresidentSessionAssignment(assignments, session, now);
    if (!active || active.organisationScope.id !== session.organisation.id) return null;
    return {
      role: session.role,
      organisationId: session.organisation.id,
      organisationKind: organisation.kind,
    };
  }
  if (session.role === "teacher") {
    return organisation.kind === "institution"
      ? { role: session.role, organisationId: organisation.id, organisationKind: organisation.kind }
      : null;
  }
  if (session.role === "institution_admin") {
    return hasResourceScope(session.resourceScopes, `institution:${organisation.id}`)
      ? { role: session.role, organisationId: organisation.id, organisationKind: organisation.kind }
      : null;
  }
  if (session.role === "royal_college_staff") {
    return organisation.id === ORGANISATIONS.royalCollege.id && hasResourceScope(session.resourceScopes, "staff:central")
      ? { role: session.role, organisationId: organisation.id, organisationKind: organisation.kind }
      : null;
  }
  return null;
}

export function canReadGradeReport(authority: GradeReportAuthority, report: GradeReport) {
  const access = getAccess(authority);
  if (!access) return false;
  switch (access.role) {
    case "teacher":
    case "institution_admin":
      if (access.organisationKind === "institution") return report.institutionId === access.organisationId;
      return access.organisationKind === "college" && report.collegeId === access.organisationId;
    case "president":
      return access.organisationKind === "college"
        ? report.collegeId === access.organisationId
        : access.organisationId === ORGANISATIONS.royalCollege.id &&
          (report.status === "president_certified" || report.status === "published");
    case "royal_college_staff":
      return access.organisationId === ORGANISATIONS.royalCollege.id &&
        (report.status === "president_certified" || report.status === "published");
    default:
      return false;
  }
}

function forbidden(): never {
  throw new GradeReportError("forbidden", "ไม่มีสิทธิ์ดำเนินการกับรายงานผลการเรียนนี้");
}

function invalidInput(message: string): never {
  throw new GradeReportError("invalid_input", message);
}

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeGradeReportInput(input: CreateGradeReportInput): CreateGradeReportInput {
  const title = readText(input?.title);
  if (!title) invalidInput("กรุณาระบุชื่อรายงาน");
  const { academicYear, term, rows } = input;
  if (!Number.isInteger(academicYear) || academicYear < 1 || academicYear > 9998) {
    invalidInput("กรุณาระบุปีการศึกษาเป็นจำนวนเต็มที่ถูกต้อง");
  }
  if (term !== 1 && term !== 2) invalidInput("กรุณาระบุภาคเรียน 1 หรือ 2");
  if (!Array.isArray(rows) || !rows.length) invalidInput("กรุณาระบุผลการเรียนอย่างน้อยหนึ่งรายการ");

  const seen = new Set<string>();
  const normalizedRows = Array.from(rows, (row: CreateGradeReportInput["rows"][number], index) => {
    const studentId = readText(row?.studentId);
    const studentName = readText(row?.studentName);
    if (!studentId || !studentName) invalidInput(`แถวที่ ${index + 1} ต้องระบุรหัสและชื่อผู้เรียน`);
    if (!GRADE_CODES.includes(row.grade)) invalidInput(`เกรดในแถวที่ ${index + 1} ไม่ถูกต้อง`);
    const key = studentId.toUpperCase();
    if (seen.has(key)) invalidInput(`รหัสผู้เรียนในแถวที่ ${index + 1} ซ้ำ`);
    seen.add(key);
    return { studentId, studentName, grade: row.grade };
  });
  return { title, academicYear, term, rows: normalizedRows };
}

function actionBy(authority: GradeReportAuthority): GradeReportAction {
  const { session, now } = authority;
  if (!session) forbidden();
  return { at: now.toISOString(), userId: session.userId, userName: session.displayName };
}

/** เจ้าหน้าที่สถาบันและอาจารย์บันทึกผลแล้วส่งตรงให้ประธานวิทยาลัย */
export function submitGradeReport(
  authority: GradeReportAuthority,
  id: string,
  input: CreateGradeReportInput,
): GradeReport {
  const access = getAccess(authority);
  if (!access || (access.role !== "teacher" && access.role !== "institution_admin")) forbidden();
  if (access.organisationKind !== "institution") forbidden();
  const institution = ORGANISATION_LIST.find(({ id }) => id === access.organisationId);
  const college = ORGANISATION_LIST.find(({ id }) => id === institution?.parentId);
  if (!institution || college?.kind !== "college" || college.parentId !== ORGANISATIONS.royalCollege.id) {
    forbidden();
  }
  return {
    ...normalizeGradeReportInput(input),
    id,
    institutionId: institution.id,
    institutionName: institution.name,
    collegeId: college.id,
    collegeName: college.name,
    status: "submitted",
    submitted: actionBy(authority),
  };
}

const transitions = {
  certifyByPresident: {
    roles: ["president"] as const,
    from: ["submitted", "staff_certified"] as const,
    to: "president_certified",
    record: "presidentCertification",
  },
  publishReport: {
    roles: ["royal_college_staff", "president"] as const,
    from: ["president_certified"] as const,
    to: "published",
    record: "publication",
  },
} as const;

export type GradeReportCommand = keyof typeof transitions;

export function transitionGradeReport(
  authority: GradeReportAuthority,
  report: GradeReport,
  command: GradeReportCommand,
): GradeReport {
  const access = getAccess(authority);
  const transition = transitions[command];
  if (!access || !transition || !transition.roles.some((role) => role === access.role)) forbidden();

  if (command === "certifyByPresident") {
    if (access.organisationKind !== "college" || access.organisationId !== report.collegeId) forbidden();
  } else if (access.organisationId !== ORGANISATIONS.royalCollege.id) {
    forbidden();
  }

  if (!(transition.from as readonly string[]).includes(report.status)) {
    throw new GradeReportError("invalid_transition", report.status === "published"
      ? "รายงานที่ประกาศแล้วไม่สามารถเปลี่ยนแปลงได้"
      : "ยังไม่สามารถดำเนินการได้ในสถานะปัจจุบัน");
  }
  return { ...report, status: transition.to, [transition.record]: actionBy(authority) };
}

export function toGradeReportAnnouncement(report: GradeReport): GradeReportAnnouncement | null {
  if (report.status !== "published" || !report.publication) return null;
  return {
    id: report.id,
    title: report.title,
    academicYear: report.academicYear,
    term: report.term,
    institutionName: report.institutionName,
    collegeName: report.collegeName,
    publishedAt: report.publication.at,
    passList: report.rows
      .filter(({ grade }) => grade === "S")
      .map(({ studentName }) => ({ studentName })),
  };
}
