import type { ApplicationKind, ApplicationStatus } from "./model";

/**
 * ขั้นตอนการสมัครของแต่ละเส้นทาง (ไม่มี React) — ใช้ทั้งเส้นความคืบหน้าในหน้าใบสมัคร
 * และการบอกจำนวนขั้นตอนล่วงหน้าในหน้าเลือกหลักสูตร (server component)
 */
export const flows: Readonly<Record<ApplicationKind, readonly { label: string; statuses: readonly ApplicationStatus[] }[]>> = {
  // ตามสไลด์: สมัครไปยังสถาบันฝึกอบรม → ชำระค่าลงทะเบียน → ฝึกอบรม ณ สถาบันฝึกอบรม → รายงานผล/ประกาศรับรอง
  study: [
    { label: "สมัครไปยังสถาบันฝึกอบรม", statuses: ["draft"] },
    { label: "ชำระค่าลงทะเบียน", statuses: ["awaiting_payment", "payment_review"] },
    { label: "สมาชิกวิสามัญ (Credit Bank)", statuses: ["membership_pending"] },
    { label: "ฝึกอบรม ณ สถาบันฝึกอบรม", statuses: ["enrolled"] },
    { label: "สำเร็จการฝึกอบรม / ประกาศรับรอง", statuses: ["completed"] },
  ],
  entrance_exam: [
    { label: "กรอกใบสมัคร", statuses: ["draft"] },
    { label: "ชำระค่าสมัครสอบคัดเลือก", statuses: ["awaiting_payment"] },
    { label: "ตรวจคุณสมบัติ / พิจารณาสิทธิ์สอบ", statuses: ["under_review", "needs_revision", "awaiting_president", "president_approved", "rejected"] },
    { label: "สอบคัดเลือก", statuses: ["eligible", "failed"] },
    { label: "ผ่าน → ลงทะเบียน + ชำระค่าลงทะเบียน", statuses: ["passed", "awaiting_tuition", "payment_review"] },
    { label: "สมาชิกวิสามัญ", statuses: ["membership_pending"] },
    { label: "ฝึกอบรม ณ สถาบันฝึกอบรม", statuses: ["enrolled", "completed"] },
  ],
  approval_exam: [
    { label: "กรอกใบสมัคร", statuses: ["draft"] },
    { label: "ชำระค่าสมัคร", statuses: ["awaiting_payment"] },
    { label: "ตรวจคุณสมบัติ / พิจารณาสิทธิ์สอบ", statuses: ["under_review", "needs_revision", "awaiting_president", "president_approved", "rejected"] },
    { label: "มีสิทธิ์สอบ", statuses: ["eligible", "failed"] },
    { label: "สอบผ่าน → สภาฯ พิจารณา", statuses: ["passed", "approval_denied"] },
    { label: "หนังสืออนุมัติ / สมาชิกสามัญ", statuses: ["approval_issued"] },
  ],
};

/** ขั้นสมาชิกวิสามัญของสมัครตรงมีเฉพาะ Credit Bank */
export function flowSteps(kind: ApplicationKind, creditBank: boolean) {
  return flows[kind].filter((step) => !(kind === "study" && step.statuses.includes("membership_pending") && !creditBank));
}

/** ชื่อขั้นตอนการสมัคร ใช้บอกผู้สมัครล่วงหน้าว่ามีกี่ขั้น */
export function applicationFlowLabels(kind: ApplicationKind, creditBank: boolean) {
  return flowSteps(kind, creditBank).map((step) => step.label);
}
