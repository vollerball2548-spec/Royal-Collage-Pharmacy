import { hasResourceScope, ORGANISATIONS } from "./access-model";
import type { PortalSession } from "./mock-login";

type WorkflowSession = Pick<PortalSession, "role" | "organisation"> & { resourceScopes?: readonly string[] };

/**
 * เส้นทางของขั้นตอนงานการศึกษา — ใช้บทบาทเดิมของระบบเท่านั้น
 * ไม่มีการเพิ่มหรือเปลี่ยนชื่อบทบาท: institution_admin, teacher, president,
 * royal_college_staff, student, super_admin
 */
export const EDUCATION_WORKFLOW_ROUTES = {
  collegeApplications: "/institution/applications",
  institutionGradeReports: "/institution/grade-reports",
  teacherGradeReports: "/teacher/grade-reports",
  presidentApplications: "/president/applications",
  presidentGradeReports: "/president/grade-reports",
  royalGradeReports: "/staff/grade-reports",
  royalPresidentGradeReports: "/president/training-results",
  publishedTrainingResults: "/announcements/training-results",
} as const;

export function isInstitutionAccount(session: WorkflowSession | null) {
  return session?.role === "institution_admin";
}

export function isCollegeStaff(session: WorkflowSession | null) {
  return isInstitutionAccount(session) && session?.organisation.kind === "college" &&
    hasResourceScope(session.resourceScopes ?? [], `institution:${session.organisation.id}`);
}

export function isTrainingInstitution(session: WorkflowSession | null) {
  return isInstitutionAccount(session) && session?.organisation.kind === "institution" &&
    hasResourceScope(session.resourceScopes ?? [], `institution:${session.organisation.id}`);
}

export function isCollegePresident(session: WorkflowSession | null) {
  return session?.role === "president" && session.organisation.kind === "college";
}

export function isRoyalCollegePresident(session: WorkflowSession | null) {
  return session?.role === "president" && session.organisation.id === ORGANISATIONS.royalCollege.id;
}

export function isRoyalCollegeStaff(session: WorkflowSession | null) {
  return session?.role === "royal_college_staff" &&
    session.organisation.id === ORGANISATIONS.royalCollege.id &&
    hasResourceScope(session.resourceScopes ?? [], "staff:central");
}

/** ผู้บันทึกผลการศึกษา: อาจารย์และเจ้าหน้าที่สถาบันฝึกอบรมในสังกัดวิทยาลัย (ระดับวิทยาลัยดูอย่างเดียว) */
export function canSubmitGradeReports(session: WorkflowSession | null) {
  return session?.role === "teacher" || isTrainingInstitution(session);
}

/** ผู้อนุมัติและประกาศผล: เจ้าหน้าที่ราชวิทยาลัยหรือประธานราชวิทยาลัย */
export function canPublishTrainingResults(session: WorkflowSession | null) {
  return isRoyalCollegeStaff(session) || isRoyalCollegePresident(session);
}

/**
 * ตรวจสิทธิ์ระดับหน้า เพื่อไม่ให้เปิด URL ตรงข้ามบทบาทได้
 * การตรวจขอบเขตองค์กรของข้อมูลจริงยังทำซ้ำในโดเมนก่อนบันทึกทุกครั้ง
 */
export function canAccessEducationWorkflowRoute(
  session: WorkflowSession | null,
  pathname: string,
): boolean {
  const route = (Object.values(EDUCATION_WORKFLOW_ROUTES) as readonly string[])
    .find((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (!route) return true;
  switch (route) {
    case EDUCATION_WORKFLOW_ROUTES.collegeApplications:
    case EDUCATION_WORKFLOW_ROUTES.institutionGradeReports:
      return isCollegeStaff(session) || isTrainingInstitution(session);
    case EDUCATION_WORKFLOW_ROUTES.teacherGradeReports:
      return session?.role === "teacher";
    case EDUCATION_WORKFLOW_ROUTES.presidentApplications:
    case EDUCATION_WORKFLOW_ROUTES.presidentGradeReports:
      return isCollegePresident(session);
    case EDUCATION_WORKFLOW_ROUTES.royalGradeReports:
      return isRoyalCollegeStaff(session);
    case EDUCATION_WORKFLOW_ROUTES.royalPresidentGradeReports:
      return isRoyalCollegePresident(session);
    default:
      return true;
  }
}
