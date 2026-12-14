"use client";

import { usePathname } from "next/navigation";

import { COLLEGE_LEVEL_NAV_ITEMS, INSTITUTION_NAV_ITEMS } from "@/roles/institution/institution-workspace";
import { canAccessInstitutionRoute, institutionResourceId, isCollegeLevelSession } from "@/roles/institution/institution-access";
import { RoleWorkspaceShell } from "@/roles/shared/components/workspace/RoleWorkspaceShell";
import { ForbiddenState, LoadingState } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";

/** เลือกเมนูตามบทบาทงานการศึกษาที่ผูกกับองค์กรของบัญชี */
export function InstitutionWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { session } = usePortalSession();
  const collegeLevel = isCollegeLevelSession(session);
  return (
    <RoleWorkspaceShell
      area="institution"
      role="institution_admin"
      navItems={collegeLevel ? COLLEGE_LEVEL_NAV_ITEMS : INSTITUTION_NAV_ITEMS}
      resourceId={session ? institutionResourceId(session.organisation.id) : undefined}
    >
      <InstitutionRouteBoundary>{children}</InstitutionRouteBoundary>
    </RoleWorkspaceShell>
  );
}

function InstitutionRouteBoundary({ children }: { children: React.ReactNode }) {
  const { session, isReady } = usePortalSession();
  const pathname = usePathname();
  if (!isReady) return <LoadingState label="กำลังตรวจสอบขอบเขตงาน" />;
  if (!canAccessInstitutionRoute(session, pathname)) {
    return (
      <ForbiddenState
        title="หน้านี้ไม่อยู่ในขอบเขตงานของคุณ"
        description="เจ้าหน้าที่วิทยาลัยตรวจใบสมัครและรับรองรายงาน ส่วนสถาบันฝึกอบรมดูแลผู้เรียน รายวิชา และส่งรายงานผลการศึกษา"
      />
    );
  }
  return children;
}
