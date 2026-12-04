"use client";

import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { WorkspaceHeader } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { ScopedWorkQueue } from "@/roles/shared/features/work-queue/ApplicationWorkQueue";

/** คิวงานใบสมัครของสถาบัน — เห็นเฉพาะใบในขอบเขตตน; มติที่ประชุม/สภาฯ บันทึกโดยเจ้าหน้าที่ราชวิทยาลัย */
export default function Page() {
  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <WorkspaceHeader eyebrow="งานรับสมัคร" title="คิวงานและสรุปงานใบสมัคร" description="ใบสมัครที่ต้องตรวจ เอกสารค้าง และงานรอผู้สมัคร — เฉพาะใบสมัครที่เลือกสถาบันของคุณ" />
      <ScopedWorkQueue tasks={["review", "revision", "president", "record_approval", "payment", "selection", "result", "propose_result", "certify_term", "propose_report", "endorse", "forward"]} reviewHref="/institution/applications" />
    </PageShell>
  );
}
