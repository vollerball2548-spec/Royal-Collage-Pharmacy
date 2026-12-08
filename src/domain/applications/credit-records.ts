import type { Application } from "./model";

/**
 * รายวิชา Credit Bank ที่ผู้สมัครลงทะเบียนผ่านระบบสมัครเรียน
 * สร้างจากสำเนารายวิชาในใบสมัคร (application.subject) ซึ่งบันทึก ณ วันสมัครและไม่เปลี่ยนตาม Master Data
 * - registered = ลงทะเบียนเรียนแล้ว ยังไม่นับหน่วยกิต
 * - earned = บันทึกสำเร็จการอบรมแล้ว นับหน่วยกิต
 */
export interface CreditRecord {
  applicationId: string;
  memberId: string;
  collegeCode: string;
  programId: string;
  programTitle: string;
  subject: { id: string; code: string; titleTh: string; credits?: number };
  status: "registered" | "earned";
  registeredAt?: string;
  earnedAt?: string;
}

const enteredAt = (application: Application, status: Application["status"]) =>
  application.history.find((entry) => entry.to === status)?.at;

export function creditRecordsFor(applications: readonly Application[], memberId: string): CreditRecord[] {
  return applications
    .filter((application) => application.applicantId === memberId && application.kind === "study" && application.context.creditBank === true && application.subject
      && (application.status === "enrolled" || application.status === "completed"))
    .map((application) => ({
      applicationId: application.id,
      memberId,
      collegeCode: application.collegeCode,
      programId: application.offeringId,
      programTitle: application.offeringTitle,
      subject: { ...application.subject! },
      status: application.status === "completed" ? "earned" as const : "registered" as const,
      ...(enteredAt(application, "enrolled") ? { registeredAt: enteredAt(application, "enrolled") } : {}),
      ...(application.status === "completed" && enteredAt(application, "completed") ? { earnedAt: enteredAt(application, "completed") } : {}),
    }));
}

/** หน่วยกิตที่ได้แล้ว — นับเฉพาะรายวิชาที่สำเร็จและมีหน่วยกิตระบุ */
export function earnedCredits(records: readonly CreditRecord[]) {
  return records.reduce((sum, record) => sum + (record.status === "earned" ? record.subject.credits ?? 0 : 0), 0);
}
