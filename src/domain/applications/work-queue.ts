import type { Application } from "./model";
import { amountDue, registrationPaid, registryTargetOf } from "./workflow";

/**
 * คิวงานจากสถานะใบสมัครจริง (อ่านอย่างเดียว ไม่มี store แยก)
 * ใครทำงานไหนได้ยังตัดสินที่ canActOn — ไฟล์นี้แค่จัดกลุ่มเพื่อแสดงผล
 */
export type WorkTask = "review" | "revision" | "president" | "record_approval" | "payment" | "selection" | "result" | "propose_result" | "council" | "registry" | "certify_term" | "resubmit_report" | "propose_report" | "endorse" | "forward" | "certify" | "verify_payment";

export const workTaskMeta: Readonly<Record<WorkTask, { label: string; owner: "staff" | "applicant" | "college" | "president" | "royal" }>> = {
  review: { label: "รอตรวจเอกสาร / คุณสมบัติ", owner: "staff" },
  revision: { label: "เอกสารค้าง (รอผู้สมัครแก้ไข)", owner: "applicant" },
  president: { label: "รอประธานวิทยาลัยพิจารณาอนุมัติผู้สมัคร", owner: "president" },
  record_approval: { label: "รอบันทึกผลอนุมัติและแจ้งผู้สมัคร", owner: "staff" },
  payment: { label: "รอผู้สมัครชำระเงิน", owner: "applicant" },
  selection: { label: "รอสถาบันบันทึกผลคัดเลือก / สัมภาษณ์", owner: "staff" },
  result: { label: "รอประกาศผลสอบ", owner: "college" },
  propose_result: { label: "รอเสนอผลสอบต่อที่ประชุมราชวิทยาลัย", owner: "college" },
  council: { label: "รอบันทึกมติสภาฯ", owner: "royal" },
  registry: { label: "รอขึ้นทะเบียนสมาชิก", owner: "royal" },
  certify_term: { label: "รอวิทยาลัยรับรองผลประจำภาค", owner: "college" },
  resubmit_report: { label: "ประธานส่งรายงานผลกลับ รอสถาบันส่งใหม่", owner: "staff" },
  propose_report: { label: "รอเสนอรายงานผลต่อประธานวิทยาลัย", owner: "staff" },
  endorse: { label: "รอประธานวิทยาลัยรับรองรายงานผล", owner: "president" },
  forward: { label: "รอส่งรายงานผลให้ราชวิทยาลัย", owner: "staff" },
  certify: { label: "รอที่ประชุมราชวิทยาลัย / ออกประกาศรับรอง", owner: "royal" },
  verify_payment: { label: "รอยืนยันการชำระเงิน (ไม่เกิน 7 วัน)", owner: "royal" },
};

export function workTaskOf(application: Application): WorkTask | undefined {
  const target = registryTargetOf(application);
  if (target) return registrationPaid(application, target) ? "registry" : "payment";
  switch (application.status) {
    case "payment_review": return "verify_payment";
    case "under_review": return "review";
    case "needs_revision": return "revision";
    case "awaiting_president": return "president";
    case "president_approved": return "record_approval";
    case "awaiting_payment":
    case "awaiting_tuition": return "payment";
    case "eligible": return application.kind === "approval_exam" || application.institutionResult ? "result" : "selection";
    case "passed": return application.kind === "approval_exam" ? (application.resultProposal ? "council" : "propose_result") : undefined;
    case "enrolled": {
      const report = application.completionReport;
      if (!report) {
        if (application.history.some((entry) => entry.action === "submit_report")) return "resubmit_report";
        const lastTerm = application.termReports?.at(-1);
        if (lastTerm && !lastTerm.certifiedAt) return "certify_term";
        return amountDue(application) ? "payment" : undefined;
      }
      if (report.forwardedAt) return "certify";
      if (report.endorsedAt) return "forward";
      return report.proposedAt ? "endorse" : "propose_report";
    }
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
