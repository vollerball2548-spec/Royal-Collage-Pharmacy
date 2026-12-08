import type { Application } from "./model";
import { registrationPaid, registryTargetOf } from "./workflow";

/**
 * คิวงานจากสถานะใบสมัครจริง (อ่านอย่างเดียว ไม่มี store แยก)
 * ใครทำงานไหนได้ยังตัดสินที่ canActOn — ไฟล์นี้แค่จัดกลุ่มเพื่อแสดงผล
 */
export type WorkTask = "review" | "revision" | "payment" | "result" | "council" | "registry" | "endorse" | "certify" | "verify_payment";

export const workTaskMeta: Readonly<Record<WorkTask, { label: string; owner: "staff" | "applicant" | "royal" }>> = {
  review: { label: "รอตรวจเอกสาร / คุณสมบัติ", owner: "staff" },
  revision: { label: "เอกสารค้าง (รอผู้สมัครแก้ไข)", owner: "applicant" },
  payment: { label: "รอผู้สมัครชำระเงิน", owner: "applicant" },
  result: { label: "รอบันทึกผลสอบ", owner: "royal" },
  council: { label: "รอบันทึกมติสภาฯ", owner: "royal" },
  registry: { label: "รอขึ้นทะเบียนสมาชิก", owner: "royal" },
  endorse: { label: "รอวิทยาลัยเห็นชอบรายงานผล", owner: "staff" },
  certify: { label: "รอออกประกาศรับรองรายชื่อ", owner: "royal" },
  verify_payment: { label: "รอยืนยันการชำระเงิน (ไม่เกิน 7 วัน)", owner: "royal" },
};

export function workTaskOf(application: Application): WorkTask | undefined {
  const target = registryTargetOf(application);
  if (target) return registrationPaid(application, target) ? "registry" : "payment";
  switch (application.status) {
    case "payment_review": return "verify_payment";
    case "under_review": return "review";
    case "needs_revision": return "revision";
    case "awaiting_payment":
    case "awaiting_tuition": return "payment";
    case "eligible": return application.kind === "study" ? undefined : "result";
    case "passed": return application.kind === "approval_exam" ? "council" : undefined;
    case "enrolled": return application.completionReport ? (application.completionReport.endorsedAt ? "certify" : "endorse") : undefined;
    default: return undefined;
  }
}

export interface WorkItem { task: WorkTask; application: Application }

export function workQueue(applications: readonly Application[], tasks: readonly WorkTask[] = Object.keys(workTaskMeta) as WorkTask[]): WorkItem[] {
  return applications.flatMap((application) => {
    const task = workTaskOf(application);
    return task && tasks.includes(task) ? [{ task, application }] : [];
  });
}

export function countByTask(items: readonly WorkItem[]) {
  const counts = Object.fromEntries(Object.keys(workTaskMeta).map((task) => [task, 0])) as Record<WorkTask, number>;
  for (const item of items) counts[item.task] += 1;
  return counts;
}
