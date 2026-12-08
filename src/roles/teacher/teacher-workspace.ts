import type { WorkspaceNavItem } from "@/roles/shared/components/workspace/RoleWorkspaceShell";
import { EDUCATION_WORKFLOW_ROUTES } from "@/roles/shared/features/roles/education-workflow-access";

export const TEACHER_NAV_ITEMS = [
  { href: "/teacher/dashboard", icon: "dashboard", label: "ภาพรวม" },
  { href: "/teacher/courses", icon: "menu_book", label: "รายวิชาที่ได้รับมอบหมาย" },
  { href: "/teacher/schedule", icon: "calendar_month", label: "ตารางสอน" },
  { href: "/teacher/course-proposals", icon: "post_add", label: "คำขอหลักสูตร" },
  { href: "/teacher/results", icon: "fact_check", label: "ผลการเรียนแบบผ่าน/ไม่ผ่าน" },
  { href: EDUCATION_WORKFLOW_ROUTES.teacherGradeReports, icon: "grading", label: "บันทึกและส่งรายงานผลการศึกษา" },
  { href: "/teacher/history", icon: "history", label: "ประวัติการดำเนินการ" },
] as const satisfies readonly WorkspaceNavItem[];
