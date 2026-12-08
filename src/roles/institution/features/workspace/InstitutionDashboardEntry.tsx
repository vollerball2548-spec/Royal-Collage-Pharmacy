"use client";

import CollegeWorkspacePage from "@/roles/institution/features/college/CollegeWorkspacePage";
import InstitutionWorkspacePage from "@/roles/institution/features/workspace/InstitutionWorkspacePage";
import { isCollegeLevelSession } from "@/roles/institution/institution-access";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";

/** หน้าแรกของ Institution Portal: ระดับวิทยาลัยเห็นงานวิทยาลัย ระดับสถาบันเห็นภาพรวมสถาบัน */
export default function InstitutionDashboardEntry() {
  const { session } = usePortalSession();
  return isCollegeLevelSession(session) ? <CollegeWorkspacePage /> : <InstitutionWorkspacePage section="dashboard" />;
}
