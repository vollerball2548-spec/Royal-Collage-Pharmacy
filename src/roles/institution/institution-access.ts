import {
  hasResourceScope,
  organisationContains,
} from "@/roles/shared/features/roles/access-model";
import {
  canAccessEducationWorkflowRoute,
  EDUCATION_WORKFLOW_ROUTES,
  isCollegeStaff,
  isInstitutionAccount,
  isTrainingInstitution,
} from "@/roles/shared/features/roles/education-workflow-access";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";

/** Resource Scope ของเจ้าหน้าที่สถาบัน / วิทยาลัย (role เดียวกัน) */
export function institutionResourceId(organisationId: string) {
  return `institution:${organisationId}`;
}

/** เจ้าหน้าที่ระดับวิทยาลัย: เห็นใบสมัครของวิทยาลัยตนทั้งหมด (รวมทุกสถาบันในวิทยาลัย) */
export function isCollegeLevelSession(session: PortalSession | null) {
  if (!session || !isCollegeStaff(session)) return false;
  return hasResourceScope(session.resourceScopes, institutionResourceId(session.organisation.id));
}

// หน้าผู้เรียน อาจารย์ และรายวิชาเป็นงานเฉพาะสถาบันรายแห่ง
export const COLLEGE_LEVEL_ROUTES = [
  "/institution/dashboard", "/institution/work-queue", "/institution/rounds", "/institution/exam-results",
  EDUCATION_WORKFLOW_ROUTES.collegeApplications, EDUCATION_WORKFLOW_ROUTES.institutionGradeReports,
] as const;

export function canAccessInstitutionRoute(session: PortalSession | null, pathname: string) {
  if (pathname !== "/institution" && !pathname.startsWith("/institution/")) return false;
  if (!isInstitutionAccount(session) || !canAccessEducationWorkflowRoute(session, pathname)) return false;
  if (isTrainingInstitution(session)) return true;
  return isCollegeStaff(session) && (pathname === "/institution" ||
    COLLEGE_LEVEL_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`)));
}

/** ข้อมูลขององค์กรใต้วิทยาลัยของเจ้าหน้าที่ (หรือของวิทยาลัยเอง) */
export function isInCollegeScope(session: PortalSession, organisationId: string) {
  return organisationContains(session.organisation, organisationId);
}
