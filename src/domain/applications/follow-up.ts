import type { NotificationMessage } from "@/data/notifications/adapter";
import { applicationKindLabel, applicationStatusMeta, type Application } from "./model";
import { registrationPaid, registryTargetOf, type RegistryTarget } from "./workflow";

/**
 * งานต่อเนื่องหลังเปลี่ยนสถานะ (ไม่มี I/O): อีเมลแจ้งผู้สมัคร และคิวส่งต่อทะเบียนสมาชิก
 */

const NOTIFY_ON = new Set<Application["status"]>(["needs_revision", "eligible", "rejected", "passed", "failed", "approval_issued", "approval_denied", "completed"]);

/** สถานะอาจไม่เปลี่ยน แต่ผู้สมัครต้องรู้ผล — รายละเอียดอยู่ในหมายเหตุของประวัติ */
const NOTIFY_ACTIONS = ["record_selection", "certify_term", "record_assessment"];

/** ข้อความแจ้งผู้สมัครเมื่อสถานะเปลี่ยนเป็นจุดที่ผู้สมัครต้องรู้ — undefined เมื่อไม่ต้องแจ้งหรือไม่มีอีเมล */
export function notificationFor(before: Application, after: Application): NotificationMessage | undefined {
  const to = String(after.answers.email ?? "").trim();
  if (!to) return undefined;
  const resultChanged = before.examResult?.decision !== after.examResult?.decision && after.examResult !== undefined;
  const informs = after.history.length > before.history.length && NOTIFY_ACTIONS.includes(after.history.at(-1)!.action);
  if (before.status === after.status && !resultChanged && !informs) return undefined;
  // สมัครตรง: ไม่มีขั้นประกาศสิทธิ์สอบ จึงแจ้งผลเมื่อเจ้าหน้าที่บันทึกผลอนุมัติ
  if (!NOTIFY_ON.has(after.status) && !informs && before.status !== "president_approved") return undefined;
  const lines = [
    `เรียน ${after.applicantName}`,
    `${applicationKindLabel[after.kind]}: ${after.offeringTitle}`,
    `เลขที่ใบสมัคร ${after.id}`,
    `สถานะ: ${applicationStatusMeta[after.status].label}`,
    ...(after.status === "eligible" && after.eligibilityAnnouncement ? [`ประกาศรายชื่อผู้มีสิทธิ์สอบ: ${after.eligibilityAnnouncement.file.name} (เปิดได้ที่หน้าใบสมัคร)`, `รายละเอียดการสอบ: ${after.eligibilityAnnouncement.examDetails}`] : []),
    ...(after.councilApproval ? [`มติสภาเภสัชกรรม: การประชุม ${after.councilApproval.meetingNo} · ประกาศเลขที่ ${after.councilApproval.announcementNo}`] : []),
    ...(after.status === "completed" ? ["ดาวน์โหลดประกาศรับรองรายชื่อได้ที่หน้าใบสมัคร แล้วขอใบประกาศนียบัตรผ่านระบบ E-Service สภาเภสัชกรรม"] : []),
    ...(after.history.at(-1)?.note && after.status !== "approval_issued" && after.status !== "approval_denied" ? [`หมายเหตุ: ${after.history.at(-1)!.note}`] : []),
    "ตรวจสอบรายละเอียดได้ที่เมนู ใบสมัครของฉัน",
  ];
  return {
    to,
    subject: `[P-COR] ${applicationStatusMeta[after.status].label} — ${after.offeringTitle}`,
    body: lines.join("\n"),
    reference: `${after.id}:${after.status}:${after.history.length}`,
  };
}

export type { RegistryTarget };

export interface RegistryQueueItem {
  applicationId: string;
  applicantId: string;
  applicantName: string;
  licenseNumber: string;
  target: RegistryTarget;
  reason: string;
  status: "awaiting_payment" | "ready";
}

/** ผู้ที่ต้องส่งต่อทะเบียนสมาชิก: สามัญ (สภาฯ อนุมัติหนังสืออนุมัติ) / วิสามัญ (สอบคัดเลือกผ่านแล้วลงทะเบียน หรือเรียน Credit Bank) */
export function registryQueue(applications: readonly Application[]): RegistryQueueItem[] {
  return applications.flatMap((application): RegistryQueueItem[] => {
    const target = registryTargetOf(application);
    if (!target) return [];
    return [{
      applicationId: application.id, applicantId: application.applicantId, applicantName: application.applicantName, licenseNumber: application.licenseNumber,
      target,
      reason: target === "ordinary" ? `หนังสืออนุมัติ ${application.offeringTitle}` : application.offeringTitle,
      status: registrationPaid(application, target) ? "ready" : "awaiting_payment",
    }];
  });
}
