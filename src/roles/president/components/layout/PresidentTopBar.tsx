"use client";

import { usePathname } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { usePresidentAccess } from "@/roles/president/president-access";
import { WorkspaceAccountMenu } from "@/roles/shared/components/workspace/RoleWorkspaceShell";
import { PortalTopBar } from "@/roles/shared/components/layout/PortalTopBar";
import { EDUCATION_WORKFLOW_ROUTES } from "@/roles/shared/features/roles/education-workflow-access";

const pageTitles: Record<string, string> = {
  "/president/dashboard": "ภาพรวมประธาน / ผู้ลงนาม",
  "/president/signatures": "เอกสารรอลงนาม",
  "/president/history": "ประวัติการพิจารณา",
  "/president/profile": "ตำแหน่งและหน่วยงานที่มีสิทธิ์ลงนาม",
  [EDUCATION_WORKFLOW_ROUTES.presidentApplications]: "พิจารณาใบสมัคร",
  [EDUCATION_WORKFLOW_ROUTES.presidentGradeReports]: "รับรองรายงานผลการศึกษา",
  [EDUCATION_WORKFLOW_ROUTES.royalPresidentGradeReports]: "อนุมัติและประกาศผลการฝึกอบรม",
};

export default function PresidentTopBar() {
  const pathname = usePathname();
  const { assignment } = usePresidentAccess();
  const title = pathname.startsWith("/president/signatures/")
    ? "ตรวจสอบและลงนามคำร้อง"
    : pageTitles[pathname] ?? "ระบบงานประธาน";

  return (
    <PortalTopBar className="md:left-sidebar md:right-4">
      <div className="min-w-0"><h1 className="truncate text-sm font-semibold text-foreground">{title}</h1><p className="truncate text-xs text-muted-foreground">{assignment?.organisationScope.name}</p></div>
      <div className="flex shrink-0 items-center gap-2">
        <Badge variant="success" className="hidden h-auto py-1 sm:inline-flex">วาระปัจจุบัน</Badge>
        <WorkspaceAccountMenu
          displayName={assignment?.userName ?? "กำลังโหลดข้อมูลบัญชี"}
          roleLabel="ประธาน / ผู้ลงนาม"
          organisationName={assignment?.organisationScope.name ?? "กำลังโหลดข้อมูลองค์กร"}
        />
      </div>
    </PortalTopBar>
  );
}
