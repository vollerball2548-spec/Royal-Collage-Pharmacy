import { describe, expect, it } from "vitest";

import { ORGANISATIONS, SYSTEM_ROLES } from "./access-model";
import { canPortalSessionAccessArea } from "./access-control";
import {
  canAccessEducationWorkflowRoute,
  canPublishTrainingResults,
  canSubmitGradeReports,
  EDUCATION_WORKFLOW_ROUTES,
  isCollegePresident,
  isCollegeStaff,
  isRoyalCollegePresident,
  isRoyalCollegeStaff,
  isTrainingInstitution,
} from "./education-workflow-access";
import { resolvePortalLogin } from "./mock-login";

const login = (account: string) => resolvePortalLogin(account, "2222", undefined, [], []).session;
/** เจ้าหน้าที่ที่ admin กำหนดให้สังกัดวิทยาลัยโดยตรง (ไม่มีบัญชีเดโมแยกแล้ว) */
const collegeScoped = () => ({ ...login("institution"), organisation: ORGANISATIONS.therapeuticCollege, resourceScopes: [`institution:${ORGANISATIONS.therapeuticCollege.id}`] });

describe("สิทธิ์ตามขั้นตอนงานการศึกษาใช้บทบาทเดิมของระบบ", () => {
  it("ไม่เพิ่มหรือเปลี่ยนชื่อบทบาทในระบบ", () => {
    expect([...SYSTEM_ROLES]).toEqual([
      "student", "teacher", "institution_admin", "royal_college_staff", "president", "super_admin",
    ]);
  });

  it("แยกงานตามบัญชีเดิมโดยดูบทบาทและประเภทองค์กรจริง", () => {
    expect(isTrainingInstitution(login("institution"))).toBe(true);
    expect(isCollegeStaff(collegeScoped())).toBe(true);
    expect(isCollegePresident(login("president"))).toBe(true);
    expect(isRoyalCollegeStaff(login("officer"))).toBe(true);
    expect(isRoyalCollegePresident(login("royalpresident"))).toBe(true);
    expect(canSubmitGradeReports(login("teacher"))).toBe(true);
    expect(canPublishTrainingResults(login("officer"))).toBe(true);
    expect(canPublishTrainingResults(login("royalpresident"))).toBe(true);

    for (const account of ["teacher", "admin", "royalpresident"]) {
      expect(isCollegeStaff(login(account))).toBe(false);
    }
  });

  it("ตรวจองค์กรและ resource scope จริง แม้ชื่อบทบาทเทคนิคจะตรงกัน", () => {
    const institution = login("institution");
    expect(isTrainingInstitution({ ...institution, organisation: ORGANISATIONS.therapeuticCollege })).toBe(false);
    expect(isCollegeStaff({
      ...institution,
      organisation: ORGANISATIONS.therapeuticCollege,
      resourceScopes: [`institution:${ORGANISATIONS.siriraj.id}`],
    })).toBe(false);
    expect(isRoyalCollegeStaff({ ...login("officer"), resourceScopes: ["staff:finance"] })).toBe(false);
  });

  it("ป้องกันการเข้าหน้าโดยตรงข้ามบทบาทและองค์กร", () => {
    const route = EDUCATION_WORKFLOW_ROUTES;
    expect(canPortalSessionAccessArea(login("institution"), "institution", route.collegeApplications)).toBe(true);
    expect(canPortalSessionAccessArea(login("institution"), "institution", route.institutionGradeReports)).toBe(true);
    expect(canPortalSessionAccessArea(collegeScoped(), "institution", route.collegeApplications)).toBe(true);
    expect(canPortalSessionAccessArea(login("teacher"), "teacher", route.teacherGradeReports)).toBe(true);
    expect(canPortalSessionAccessArea(login("president"), "president", route.presidentApplications)).toBe(true);
    expect(canPortalSessionAccessArea(login("royalpresident"), "president", route.presidentGradeReports)).toBe(false);
    expect(canPortalSessionAccessArea(login("royalpresident"), "president", route.royalPresidentGradeReports)).toBe(true);
    expect(canPortalSessionAccessArea(login("admin"), "staff", route.royalGradeReports)).toBe(false);
    expect(canPortalSessionAccessArea(login("officer"), "staff", route.royalGradeReports)).toBe(true);
    expect(canAccessEducationWorkflowRoute(collegeScoped(), "/institution/students")).toBe(true);
    expect(canAccessEducationWorkflowRoute(login("institution"), route.presidentApplications)).toBe(false);
  });
});
