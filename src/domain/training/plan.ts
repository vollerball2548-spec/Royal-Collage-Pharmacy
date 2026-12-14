import type { Application } from "@/domain/applications/model";

/** การฝึกอบรมรายภาคและการสอบประเมิน — ที่มา: Flowchart วิทยาลัย ข้อ 2.3–2.5 */
export interface PlanExam {
  id: string;
  year: number;
  label: string;
  /** ผู้จัดสอบ — undefined = คณะกรรมการสอบ (วิทยาลัยหรือสถาบันบันทึกได้) */
  owner?: "college" | "institution";
}
export interface TrainingPlan {
  terms: number;
  exams: readonly PlanExam[];
  /** ประกาศนียบัตรเมื่อผ่านการสอบครบของชั้นปี */
  certificates: Readonly<Record<number, string>>;
  /** รายวิชาตามหลักสูตรของภาคเรียนที่ 1 / 2 ของปีการศึกษา — ระบบเติมให้อัตโนมัติตอนลงทะเบียน นิสิตเพิ่ม-ถอนเองได้ */
  termCourses: Readonly<Record<1 | 2, readonly string[]>>;
}

const RESIDENCY_PLAN: TrainingPlan = {
  terms: 8,
  exams: [
    { id: "y1-written", year: 1, label: "สอบข้อเขียน", owner: "college" },
    { id: "y1-oral", year: 1, label: "สอบสัมภาษณ์กรณีศึกษาปากเปล่า", owner: "college" },
    { id: "y3-written", year: 3, label: "สอบข้อเขียนเฉพาะทาง", owner: "college" },
    { id: "y3-bedside", year: 3, label: "สอบปากเปล่าข้างเตียงผู้ป่วย", owner: "institution" },
    { id: "y4-proposal", year: 4, label: "สอบโครงร่างวิทยานิพนธ์", owner: "institution" },
    { id: "y4-defense", year: 4, label: "สอบป้องกันวิทยานิพนธ์", owner: "institution" },
  ],
  certificates: { 1: "General residency in Pharmacotherapy", 3: "Specialized residency in Pharmacotherapy", 4: "Specialized fellowship in Pharmacotherapy" },
  // shortcut: ข้อมูลสมมติ ยังไม่มีรายวิชาจริงต่อภาคจากวิทยาลัย — แทนด้วยหน้ากำหนดของ admin เมื่อได้ข้อมูลจริง
  termCourses: { 1: ["วภท-301", "วภท-302"], 2: ["วภท-303", "วภท-304"] },
};
const HIGHER_DIPLOMA_PLAN: TrainingPlan = {
  terms: 2,
  exams: [{ id: "final", year: 1, label: "สอบประเมินสำเร็จการฝึกอบรม (ข้อเขียนและปากเปล่า)" }],
  certificates: {},
  // shortcut: ข้อมูลสมมติ เช่นเดียวกับวุฒิบัตร
  termCourses: { 1: ["วภท-301", "BCP-101"], 2: ["วภท-304"] },
};

/** undefined = เอกสารไม่ได้กำหนดรายภาค/รายชั้นปีของหลักสูตรนี้ (กำหนดเฉพาะเภสัชบำบัด) */
export function trainingPlanFor(application: Pick<Application, "kind" | "offeringId">): TrainingPlan | undefined {
  if (application.kind !== "entrance_exam") return undefined;
  if (application.offeringId === "board:วภท.") return RESIDENCY_PLAN;
  if (application.offeringId === "advanced:วภท.") return HIGHER_DIPLOMA_PLAN;
  return undefined;
}

/** ระยะเวลาฝึกขั้นต่ำ: ระยะสั้น 4 เดือน (Credit Bank 4.5) · ป.ขั้นสูง 1 ปี · วุฒิบัตร 4 ปี */
export function minimumDuration(application: Pick<Application, "kind" | "offeringId" | "context">) {
  if (application.kind === "study") return application.context.creditBank === true ? { months: 4, days: 15, label: "4.5 เดือน" } : { months: 4, days: 0, label: "4 เดือน" };
  return application.offeringId.startsWith("advanced:") ? { months: 12, days: 0, label: "1 ปี" } : { months: 48, days: 0, label: "4 ปี" };
}

/** สัญลักษณ์ผลรายวิชา: C นับหน่วยกิต · A ไม่นับสะสม · N ไม่มีหน่วยกิต */
export const COURSE_GRADES = { C: ["S", "U", "IP"], A: ["S", "U"], N: ["G", "P", "F"] } as const;
export type CourseType = keyof typeof COURSE_GRADES;

/** รายวิชาตามหลักสูตรของภาคเรียน "1/2569" / "2/2569" (ภาคฤดูร้อนไม่มีวิชาบังคับ) */
export function programCoursesForTerm(application: Pick<Application, "kind" | "offeringId">, term: string): readonly string[] {
  const semester = Number(term.split("/")[0]);
  return semester === 1 || semester === 2 ? trainingPlanFor(application)?.termCourses[semester] ?? [] : [];
}
