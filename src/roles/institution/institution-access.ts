import {
  hasResourceScope,
  organisationContains,
} from "@/roles/shared/features/roles/access-model";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";

/** Resource Scope ของเจ้าหน้าที่สถาบัน / วิทยาลัย (role เดียวกัน) */
export function institutionResourceId(organisationId: string) {
  return `institution:${organisationId}`;
}

/** เจ้าหน้าที่ระดับวิทยาลัย: เห็นใบสมัครของวิทยาลัยตนทั้งหมด (รวมทุกสถาบันในวิทยาลัย) */
export function isCollegeLevelSession(session: PortalSession | null) {
  return session?.role === "institution_admin" &&
    session.organisation.kind === "college" &&
    hasResourceScope(session.resourceScopes, institutionResourceId(session.organisation.id));
}

// ระดับวิทยาลัยเปิดได้เฉพาะงานใบสมัคร — หน้าผู้เรียน อาจารย์ รายวิชา ผลการเรียน ผูกกับสถาบันรายสถาบัน
export const COLLEGE_LEVEL_ROUTES = ["/institution/dashboard", "/institution/work-queue", "/institution/rounds", "/institution/applications", "/institution/exam-results"] as const;

export function canAccessInstitutionRoute(session: PortalSession | null, pathname: string) {
  if (session?.role !== "institution_admin") return false;
  if (!isCollegeLevelSession(session)) return true;
  return COLLEGE_LEVEL_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

/** ข้อมูลขององค์กรใต้วิทยาลัยของเจ้าหน้าที่ (หรือของวิทยาลัยเอง) */
export function isInCollegeScope(session: PortalSession, organisationId: string) {
  return organisationContains(session.organisation, organisationId);
}
