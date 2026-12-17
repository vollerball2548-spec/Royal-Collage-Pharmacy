import type { WorkspaceNavItem } from "@/roles/shared/components/workspace/RoleWorkspaceShell";
import { EDUCATION_WORKFLOW_ROUTES } from "@/roles/shared/features/roles/education-workflow-access";

const TEACHING_SECTION = { id: "teaching", label: "การเรียนการสอน" } as const;
const LEARNER_SECTION = { id: "learners", label: "ผู้เรียนและผลการศึกษา" } as const;
const ADMISSIONS_SECTION = { id: "admissions", label: "งานรับสมัคร" } as const;
const SUPPORT_SECTION = { id: "support", label: "งานสนับสนุน" } as const;

export const INSTITUTION_NAV_ITEMS: readonly WorkspaceNavItem[] = [
  { href: "/institution/dashboard", icon: "dashboard", label: "ภาพรวมสถาบัน" },
  { href: "/institution/courses", icon: "menu_book", label: "รายวิชาที่เปิดสอน", section: TEACHING_SECTION },
  { href: "/institution/teachers", icon: "co_present", label: "อาจารย์", section: TEACHING_SECTION },
  { href: "/institution/assignments", icon: "assignment_ind", label: "มอบหมายการสอน", section: TEACHING_SECTION },
  { href: "/institution/students", icon: "school", label: "ผู้เข้ารับการฝึกอบรม", section: LEARNER_SECTION },
  { href: "/institution/registrations", icon: "how_to_reg", label: "ติดตามสถานะลงทะเบียน", section: LEARNER_SECTION },
  { href: "/institution/results", icon: "fact_check", label: "ติดตามผลการเรียน", section: LEARNER_SECTION },
  { href: EDUCATION_WORKFLOW_ROUTES.institutionGradeReports, icon: "grading", label: "บันทึกและส่งรายงานผลการศึกษา", section: LEARNER_SECTION },
  { href: "/institution/activity-transcript", icon: "history_edu", label: "บันทึกกิจกรรม", section: LEARNER_SECTION },
  { href: "/institution/admissions", icon: "person_check", label: "อนุมัติการสมัครของผู้เรียน", section: ADMISSIONS_SECTION },
  { href: "/institution/rounds", icon: "campaign", label: "ประกาศรับสมัคร", section: ADMISSIONS_SECTION },
  { href: EDUCATION_WORKFLOW_ROUTES.collegeApplications, icon: "fact_check", label: "ตรวจใบสมัครและประกาศสิทธิ์สอบ", section: ADMISSIONS_SECTION },
  { href: "/institution/admission-exams", icon: "event_available", label: "เปิดสอบ", section: ADMISSIONS_SECTION },
  { href: "/institution/admission-results", icon: "workspace_premium", label: "ประกาศผลสอบ", section: ADMISSIONS_SECTION },
  { href: "/institution/finance", icon: "payments", label: "การเงิน", section: SUPPORT_SECTION },
] as const;

/** เมนูสำหรับเจ้าหน้าที่วิทยาลัย */
export const COLLEGE_LEVEL_NAV_ITEMS: readonly WorkspaceNavItem[] = [
  { href: "/institution/dashboard", icon: "dashboard", label: "ภาพรวมวิทยาลัย" },
  { href: "/institution/work-queue", icon: "inbox", label: "คิวงานใบสมัคร", section: ADMISSIONS_SECTION },
  { href: "/institution/rounds", icon: "campaign", label: "ประกาศรับสมัคร", section: ADMISSIONS_SECTION },
  { href: EDUCATION_WORKFLOW_ROUTES.collegeApplications, icon: "fact_check", label: "ตรวจใบสมัครและออกประกาศสิทธิ์สอบ", section: ADMISSIONS_SECTION },
  { href: "/institution/exam-results", icon: "workspace_premium", label: "ผลสอบและหนังสืออนุมัติ", section: ADMISSIONS_SECTION },
  { href: EDUCATION_WORKFLOW_ROUTES.institutionGradeReports, icon: "grading", label: "ติดตามรายงานผลการศึกษา", section: LEARNER_SECTION },
] as const;
