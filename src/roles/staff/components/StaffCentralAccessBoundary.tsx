"use client";

import {
  ForbiddenState,
  LoadingState,
} from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { canAccessStaffRoute } from "@/roles/staff/staff-access";

/** Defense-in-depth boundary: scoped Staff data/actions never mount without central access. */
export function StaffCentralAccessBoundary({ children }: { children: React.ReactNode }) {
  const { session, isReady } = usePortalSession();

  if (!isReady) {
    return <LoadingState label="กำลังตรวจสอบขอบเขตงานส่วนกลาง" />;
  }

  if (!canAccessStaffRoute(session)) {
    return (
      <ForbiddenState
        title="ไม่มีสิทธิ์เข้าถึงงานส่วนกลาง"
        description="เฉพาะเจ้าหน้าที่ราชวิทยาลัยที่มีสิทธิ์ดูข้อมูลส่วนกลางของทุกวิทยาลัย หากคุณเป็นเจ้าหน้าที่สถาบันหรือวิทยาลัย กรุณาเข้าสู่ระบบของสถาบัน"
      />
    );
  }

  return children;
}
