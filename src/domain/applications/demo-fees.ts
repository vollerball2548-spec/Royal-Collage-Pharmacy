import type { Application } from "./model";

/**
 * shortcut: ระบบเดโม่ — เมื่อประกาศยังไม่มีอัตรา ใช้อัตราตัวอย่างเพื่อให้ทดลองชำระได้
 * เปลี่ยนเป็น false เมื่อเปิดใช้จริง แล้วเจ้าหน้าที่ต้องกำหนดอัตราในรอบ/ใบสมัครก่อนเปิดชำระ
 */
export const DEMO_FALLBACK_FEES = true;

/** อัตราตัวอย่างต่อหน่วยกิต (อัตราเดียวกับค่าลงทะเบียนรายวิชาในระบบเดิม: หน่วยกิต × 1,000 บาท) */
const PER_CREDIT = 1_000;

export function demoFee(application: Pick<Application, "kind" | "subject">, purpose: "application" | "tuition"): number | undefined {
  if (!DEMO_FALLBACK_FEES) return undefined;
  if (purpose === "tuition") return 30_000;
  if (application.kind === "study") return application.subject?.credits ? application.subject.credits * PER_CREDIT : 3_000;
  return 1_000;
}
