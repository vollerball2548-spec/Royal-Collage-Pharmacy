import { describe, expect, it } from "vitest";

import { ORGANISATIONS, type OrganisationScope } from "@/roles/shared/features/roles/access-model";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";

import {
  COLLEGE_LEVEL_ROUTES,
  canAccessInstitutionRoute,
  institutionResourceId,
  isCollegeLevelSession,
  isInCollegeScope,
} from "./institution-access";

function session(organisation: OrganisationScope = ORGANISATIONS.siriraj, overrides: Partial<PortalSession> = {}): PortalSession {
  return {
    role: "institution_admin",
    displayName: "เจ้าหน้าที่",
    userId: "u",
    organisation,
    resourceScopes: [institutionResourceId(organisation.id)],
    signedInAt: "2026-12-02T00:00:00.000Z",
    ...overrides,
  };
}

describe("Institution Admin: one role for institution and college staff", () => {
  const vpt = ORGANISATIONS.therapeuticCollege;
  const college = session(vpt);
  const institution = session();

  it("tells college-level from institution-level by the organisation scope", () => {
    expect(isCollegeLevelSession(college)).toBe(true);
    expect(isCollegeLevelSession(institution)).toBe(false);
    expect(isCollegeLevelSession(session(vpt, { resourceScopes: [institutionResourceId(ORGANISATIONS.communityCollege.id)] }))).toBe(false);
    expect(isCollegeLevelSession(session(vpt, { role: "royal_college_staff" }))).toBe(false);
  });

  it("training institutions review their own applications and send grade reports", () => {
    for (const path of ["/institution/dashboard", "/institution/students", "/institution/teachers", "/institution/admission-exams", "/institution/finance", "/institution/grade-reports", "/institution/applications"]) {
      expect(canAccessInstitutionRoute(institution, path)).toBe(true);
    }
  });

  it("college-level staff open only the application work pages", () => {
    for (const path of COLLEGE_LEVEL_ROUTES) expect(canAccessInstitutionRoute(college, path)).toBe(true);
    for (const path of ["/institution/students", "/institution/teachers", "/institution/courses", "/institution/results", "/institution/finance", "/institution/admission-exams", "/institution/dashboardX"]) {
      expect(canAccessInstitutionRoute(college, path)).toBe(false);
    }
  });

  it("denies other roles and a missing session", () => {
    expect(canAccessInstitutionRoute(null, "/institution/dashboard")).toBe(false);
    expect(canAccessInstitutionRoute(session(vpt, { role: "teacher" }), "/institution/dashboard")).toBe(false);
    expect(canAccessInstitutionRoute(session(vpt, { resourceScopes: ["institution:org-inst-siriraj"] }), "/institution/dashboard")).toBe(false);
  });

  it("sees records of its own college and the institutions under it only", () => {
    expect(isInCollegeScope(college, ORGANISATIONS.siriraj.id)).toBe(true);
    expect(isInCollegeScope(college, vpt.id)).toBe(true);
    expect(isInCollegeScope(college, ORGANISATIONS.communityCollege.id)).toBe(false);
    expect(isInCollegeScope(college, ORGANISATIONS.royalCollege.id)).toBe(false);
  });
});
