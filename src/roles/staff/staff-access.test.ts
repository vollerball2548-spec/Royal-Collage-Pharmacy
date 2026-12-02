import { describe, expect, it } from "vitest";

import { canManageRounds } from "@/domain/master-data/model";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";

import {
  STAFF_CENTRAL_ORGANISATION_ID,
  STAFF_CENTRAL_RESOURCE_ID,
  canAccessStaffCentralWorkspace,
  canAccessStaffRoute,
} from "./staff-access";

function session(overrides: Partial<PortalSession> = {}): PortalSession {
  return {
    role: "royal_college_staff",
    displayName: "เจ้าหน้าที่ราชวิทยาลัย",
    userId: "staff-test",
    organisation: ORGANISATIONS.royalCollege,
    resourceScopes: [STAFF_CENTRAL_RESOURCE_ID],
    signedInAt: "2026-08-18T05:00:00.000Z",
    ...overrides,
  };
}

describe("Royal College Staff central access", () => {
  it("requires the exact Royal College organisation and central resource", () => {
    expect(STAFF_CENTRAL_ORGANISATION_ID).toBe(ORGANISATIONS.royalCollege.id);
    expect(canAccessStaffCentralWorkspace(session())).toBe(true);
    expect(canAccessStaffCentralWorkspace(session({ resourceScopes: ["*"] }))).toBe(true);
  });

  it("denies another organisation even when it has a wildcard resource", () => {
    expect(canAccessStaffCentralWorkspace(session({
      organisation: ORGANISATIONS.therapeuticCollege,
      resourceScopes: ["*"],
    }))).toBe(false);
    expect(canAccessStaffCentralWorkspace(session({
      organisation: ORGANISATIONS.system,
      resourceScopes: ["*"],
    }))).toBe(false);
  });

  it("denies missing or unrelated resource scope and the wrong role", () => {
    expect(canAccessStaffCentralWorkspace(session({ resourceScopes: [] }))).toBe(false);
    expect(canAccessStaffCentralWorkspace(session({ resourceScopes: ["staff:finance"] }))).toBe(false);
    expect(canAccessStaffCentralWorkspace(session({ role: "super_admin" }))).toBe(false);
  });
});

describe("Staff Portal is Royal College only", () => {
  it("opens every Staff page to central staff", () => {
    for (const path of ["/staff/dashboard", "/staff/finance", "/staff/applications", "/staff/members", "/staff/payments", "/staff/master-data", "/staff/exam-results"]) {
      expect(canAccessStaffRoute(session())).toBe(true);
      expect(path.startsWith("/staff/")).toBe(true);
    }
  });

  it("denies institution / college staff the Staff Portal — they work in the Institution Portal", () => {
    const vpt = ORGANISATIONS.therapeuticCollege;
    for (const staff of [
      session({ role: "institution_admin", organisation: vpt, resourceScopes: [`institution:${vpt.id}`] }),
      session({ role: "institution_admin", organisation: ORGANISATIONS.siriraj, resourceScopes: [`institution:${ORGANISATIONS.siriraj.id}`] }),
    ]) {
      expect(canAccessStaffCentralWorkspace(staff)).toBe(false);
      expect(canAccessStaffRoute(staff)).toBe(false);
    }
  });

  it("เปิด/ปิดรอบรับสมัครและรอบสอบ — เจ้าหน้าที่ราชวิทยาลัยเท่านั้น", () => {
    expect(canManageRounds("royal_college_staff")).toBe(true);
    for (const role of ["institution_admin", "super_admin", "teacher", "student"] as const) {
      expect(canManageRounds(role)).toBe(false);
    }
  });
});
