import type { Application, PaymentPurpose } from "@/domain/applications/model";
import type { ProgramKind } from "@/domain/master-data/model";

/**
 * แนวทางและขั้นตอนการเข้าฝึกอบรม — ที่มา: "ขั้นตอนการฝึกอบรมหลักสูตรเภสัชกรรม.pptx"
 * แก้ข้อความ/อัตราตามประกาศใหม่ที่ไฟล์นี้ที่เดียว
 */

/** ค่าลงทะเบียนเรียนวุฒิบัตร 4 ปี สาขาเภสัชบำบัด ต่อภาคการศึกษา (สไลด์ 13) */
export const RESIDENCY_TUITION_PER_TERM = 30_000;

const PHARMACOTHERAPY = "วภท.";
export const COUNCIL_ACCOUNT = "บัญชีสภาเภสัชกรรม";

export interface GuideSection { title: string; items: readonly string[] }

const SHORT_COURSE: readonly GuideSection[] = [
  { title: "การคัดเลือก (ตามเกณฑ์สถาบันฝึกอบรม)", items: ["สมัครไปยังสถาบันฝึกอบรม แล้วเข้ารับการฝึกอบรมเลย", "หรือ สมัครไปยังสถาบันฝึกอบรม สอบคัดเลือก แล้วเข้ารับการฝึกอบรม"] },
  { title: "ค่าลงทะเบียนและสถานที่ฝึก", items: ["ชำระค่าลงทะเบียนไปยังสถาบันฝึกอบรมโดยตรง", "ฝึกอบรม ณ สถาบันฝึกอบรมและหน่วยงานจัดฝึกอบรม"] },
  { title: "การวัดผล 4 ด้าน", items: ["ประเมินระหว่างฝึก", "นำเสนอผลงานตามภาระงานที่ได้รับมอบหมาย", "ประเมินทักษะการฝึกปฏิบัติงานจริง", "สอบข้อเขียน"] },
  { title: "เกณฑ์สำเร็จการฝึกอบรม", items: ["ประเมินระหว่างฝึกและแฟ้มปฏิบัติงาน ไม่น้อยกว่าร้อยละ 80", "สอบข้อเขียน ไม่น้อยกว่าร้อยละ 70", "สอบปฏิบัติ ไม่น้อยกว่าร้อยละ 70"] },
];

const HIGHER_DIPLOMA: readonly GuideSection[] = [
  { title: "การคัดเลือก 2 ขั้นตอน", items: ["สถาบันฝึกอบรม: สอบสัมภาษณ์", "วิทยาลัยเภสัชบำบัด: สอบข้อเขียน และสอบสัมภาษณ์กรณีศึกษาปากเปล่า"] },
  { title: "การเปิดฝึกอบรมและค่าลงทะเบียน", items: ["เปิดภาคการฝึกอบรมเดือนกรกฎาคมของทุกปี", "ฝึก ณ สถาบันฝึกอบรมและแหล่งฝึก Onsite", `ชำระค่าลงทะเบียนเข้า${COUNCIL_ACCOUNT} เป็นรายภาคการศึกษา (1 ปี = 2 ภาค)`] },
  { title: "การวัดผลระหว่างฝึกอบรม", items: ["อย่างน้อยปีละ 1 ครั้ง ด้านผลสำเร็จของกิจกรรมที่มอบหมาย ทักษะ และความรู้ความชำนาญโดยรวม ตามเกณฑ์สภาเภสัชกรรม"] },
  { title: "เกณฑ์สำเร็จการฝึกอบรม", items: ["วัดผลหลังสิ้นสุดการฝึกอบรมภายใน 1 ปี โดยสอบข้อเขียนและปากเปล่า และ/หรือวิธีอื่นโดยคณะกรรมการสอบ"] },
];

const RESIDENCY: readonly GuideSection[] = [
  { title: "การคัดเลือก", items: ["สถาบันฝึกอบรม: สอบสัมภาษณ์", "วิทยาลัยเภสัชบำบัด: สอบข้อเขียน และสอบสัมภาษณ์กรณีศึกษาปากเปล่า"] },
  { title: "ค่าใช้จ่ายและการฝึก", items: [`ค่าสมัครสอบคัดเลือก 1,000 บาท เข้า${COUNCIL_ACCOUNT}`, `ค่าลงทะเบียน ${RESIDENCY_TUITION_PER_TERM.toLocaleString("en-US")} บาทต่อภาคการศึกษา เข้า${COUNCIL_ACCOUNT} (1 ปีการศึกษา = 2 ภาค)`, "เปิดภาคการฝึกอบรมเดือนกรกฎาคมของทุกปี · ฝึกเต็มเวลา 4 ปี"] },
  { title: "การสอบประเมินผลรายชั้นปี", items: ["ปี 1: วิทยาลัยฯ สอบข้อเขียนและสัมภาษณ์กรณีศึกษาปากเปล่า → General residency in Pharmacotherapy", "ปี 2: ไม่มีการสอบประเมิน", "ปี 3: วิทยาลัยฯ สอบข้อเขียนเฉพาะทาง และสถาบันฯ สอบปากเปล่าข้างเตียง → Specialized residency", "ปี 4: สถาบันฯ สอบโครงร่างและสอบป้องกันวิทยานิพนธ์ → Specialized fellowship"] },
  { title: "สัญลักษณ์การวัดผลรายวิชา", items: ["C (นับหน่วยกิต): S ร้อยละ 70 ขึ้นไป · U 0–69.9 · IP อยู่ระหว่างการศึกษา", "A (ไม่นับหน่วยกิตสะสม): S, U", "N (ไม่มีหน่วยกิต): G, P, F"] },
  { title: "กำหนดส่งรายงานผลประจำภาค", items: ["ภาค 1 (ฝึก มิ.ย.–พ.ย.): สถาบันส่งผลภายใน ธ.ค. → วิทยาลัยฯ รับรองและแจ้งผลใน ม.ค.", "ภาค 2 (ฝึก ธ.ค.–พ.ค.): สถาบันส่งผลภายใน มิ.ย. → วิทยาลัยฯ รับรองและแจ้งผลใน ก.ค."] },
  { title: "ขอสำเร็จการฝึกอบรม", items: ["ยื่นเอกสาร 11 รายการที่เมนูคำร้อง “ขอสำเร็จการฝึกอบรม (วุฒิบัตร 4 ปี)”"] },
];

/** undefined = สไลด์ไม่มีรายละเอียดของหลักสูตรนี้ (เช่น หลักสูตร 1 ปี / 4 ปี ที่ไม่ใช่สาขาเภสัชบำบัด) */
export function trainingGuideFor(kind: ProgramKind, collegeCode: string): readonly GuideSection[] | undefined {
  if (kind === "cpe" || kind === "credit_bank") return SHORT_COURSE;
  if (collegeCode !== PHARMACOTHERAPY) return undefined;
  if (kind === "higher_diploma") return HIGHER_DIPLOMA;
  if (kind === "residency") return RESIDENCY;
  return undefined;
}

/** ผู้รับเงินของรายการชำระ — undefined เมื่อสไลด์ไม่ได้ระบุ */
export function payeeFor(application: Pick<Application, "kind" | "offeringId" | "institutionName">, purpose: PaymentPurpose): string | undefined {
  if (application.kind === "study" && purpose === "application_fee") {
    return application.institutionName ? `สถาบันฝึกอบรมโดยตรง (${application.institutionName})` : "สถาบันฝึกอบรมโดยตรง";
  }
  if (application.kind !== "entrance_exam") return undefined;
  const residency = application.offeringId === `board:${PHARMACOTHERAPY}`;
  if (purpose === "application_fee" && residency) return COUNCIL_ACCOUNT;
  if (purpose === "tuition" && (residency || application.offeringId === `advanced:${PHARMACOTHERAPY}`)) return COUNCIL_ACCOUNT;
  return undefined;
}

/** การรายงานผลการฝึกอบรม ใช้ร่วมกันทุกหลักสูตร (Flowchart วิทยาลัย ข้อ 3) */
export const REPORT_STEPS = [
  { title: "ส่งรายงานผล", detail: "สถาบันฝึกอบรมส่งใบรายงานผลไปยังวิทยาลัยที่เห็นชอบหลักสูตร" },
  { title: "เสนอประธานวิทยาลัย", detail: "เจ้าหน้าที่วิทยาลัยเสนอรายงานผลและเอกสารประกอบต่อประธานวิทยาลัย" },
  { title: "ประธานรับรองผล", detail: "ประธานวิทยาลัยพิจารณารับรองผลการฝึกอบรม" },
  { title: "ส่งราชวิทยาลัย", detail: "เจ้าหน้าที่วิทยาลัยส่งรายงานผลที่รับรองแล้วให้ราชวิทยาลัยฯ" },
  { title: "ที่ประชุมและประกาศรับรอง", detail: "ราชวิทยาลัยฯ เสนอที่ประชุมพิจารณาและออกประกาศรับรองรายชื่อผ่านเว็บไซต์" },
  { title: "ขอใบประกาศนียบัตร", detail: "ดาวน์โหลดประกาศฯ และขอใบประกาศนียบัตรผ่านระบบ E-Service สภาเภสัชกรรม" },
] as const;
