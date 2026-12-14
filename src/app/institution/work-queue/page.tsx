"use client";

import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { WorkspaceHeader } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { ScopedWorkQueue } from "@/roles/shared/features/work-queue/ApplicationWorkQueue";

/** คิวงานใบสมัครของสถาบัน — เห็นเฉพาะใบที่เลือกสถาบันตน; ผลสอบและมติสภาฯ บันทึกโดยเจ้าหน้าที่ราชวิทยาลัย */
export default function Page() {
  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <WorkspaceHeader eyebrow="งานรับสมัคร" title="คิวงานใบสมัคร" description="เลือกงานที่ต้องตรวจ หรือติดตามใบสมัครที่รอผู้สมัครแก้ไขเอกสารหรือชำระเงิน เฉพาะใบสมัครของสถาบันหรือวิทยาลัยของคุณ" />
      <ScopedWorkQueue tasks={["review", "revision", "president", "record_approval", "payment", "selection", "result", "propose_result", "certify_term", "resubmit_report", "propose_report", "endorse", "forward"]} reviewHref="/institution/applications" />
    </PageShell>
  );
}
