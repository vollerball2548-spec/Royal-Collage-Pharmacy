/**
 * Form Engine — schema กลาง
 * ฟอร์มทุกชนิด (สมัครเรียน / สอบคัดเลือก / สอบอนุมัติ / เสนอหลักสูตร) อธิบายด้วยข้อมูลชุดนี้ ไม่ hard-code หน้าจอแยก
 * ไม่มี React หรือ browser API ในไฟล์นี้ เพื่อให้ย้ายไปใช้ฝั่ง API ได้
 */

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "select"
  | "radio"
  | "checkbox"
  | "repeater"
  | "file"
  | "signature"
  | "qualifications";

/** บริบทของใบสมัคร เช่น ประเภท วิทยาลัย กลุ่มหลักสูตร — ใช้ในเงื่อนไขแสดง/บังคับ */
export type FormContext = Readonly<Record<string, string | boolean | number | undefined>>;

export type Condition =
  | { field: string; equals: unknown }
  | { field: string; in: readonly unknown[] }
  | { field: string; truthy: true }
  | { ctx: string; equals: unknown }
  | { ctx: string; in: readonly unknown[] }
  | { all: readonly Condition[] }
  | { any: readonly Condition[] }
  | { not: Condition };

export interface FieldOption {
  value: string;
  label: string;
  /** ข้อย่อยแบบ "อย่างใดอย่างหนึ่ง" (แสดงเยื้องใต้ตัวเลือก) */
  children?: readonly FieldOption[];
}

interface FieldBase {
  id: string;
  label: string;
  hint?: string;
  /** true = บังคับเสมอ; Condition = บังคับเมื่อเงื่อนไขเป็นจริง */
  required?: boolean | Condition;
  visibleWhen?: Condition;
  /** ค่าจากโปรไฟล์ผู้สมัคร (dot path) — ใช้ prefill */
  prefill?: string;
  /** ห้ามผู้สมัครแก้ (ข้อมูลจากทะเบียนสภาเภสัชกรรม) */
  locked?: boolean;
  /** กว้างเต็มแถวในหน้าจอและหน้าพิมพ์ */
  wide?: boolean;
  /** ความกว้างในตาราง 12 คอลัมน์ (จัดหลายช่องในแถวเดียวแบบฟอร์มกระดาษ) */
  width?: FieldWidth;
  /** id ของหมวดใน step (FormStep.groups) */
  group?: string;
  /** ชื่อเต็มที่ใช้ในข้อความแจ้งเตือน เมื่อ label สั้นและซ้ำกันข้ามหมวด เช่น "เลขที่" */
  errorLabel?: string;
}

export type FieldWidth = "quarter" | "third" | "half" | "full";

/** หมวดย่อยใน step — แสดงเป็นกล่องแยกพร้อมหัวข้อ */
export interface FormGroup {
  id: string;
  title: string;
  description?: string;
  /** ปุ่มคัดลอกค่าจากช่องอื่น เช่น "ใช้ที่อยู่เดียวกับสถานที่ทำงาน" (target → source) */
  copy?: { label: string; from: Readonly<Record<string, string>> };
}

export interface TextField extends FieldBase { type: "text" | "textarea"; pattern?: { regex: string; message: string }; maxLength?: number }
export interface NumberField extends FieldBase { type: "number"; min?: number; integer?: boolean }
export interface DateField extends FieldBase { type: "date" }
export interface ChoiceField extends FieldBase { type: "select" | "radio"; options: readonly FieldOption[] }
/** checkbox เดี่ยว (ไม่มี options) = ยืนยัน/ไม่ยืนยัน; มี options = เลือกได้หลายข้อ */
export interface CheckboxField extends FieldBase { type: "checkbox"; options?: readonly FieldOption[]; minSelected?: number }
export interface RepeaterField extends FieldBase { type: "repeater"; fields: readonly FieldDef[]; minItems?: number; itemLabel: string; fixedItems?: readonly Record<string, string>[] }
/** accept: "pdf" = รับเฉพาะ PDF; "image" = รูปภาพ (เก็บภาพย่อไว้แสดงในใบสมัคร PDF) */
export interface FileField extends FieldBase { type: "file"; documentId: string; accept?: "pdf" | "image" }
/** รับรองข้อความ + พิมพ์ชื่อให้ตรงกับผู้สมัคร; draw = ต้องวาดลายเซ็นดิจิทัลด้วย */
export interface SignatureField extends FieldBase { type: "signature"; statement: string; nameField: string; draw?: boolean }

/** ข้อคุณสมบัติแบบลำดับชั้น: ข้อที่มี children = ต้องเลือกข้อย่อยอย่างน้อย 1 ข้อ; ข้อสุดท้ายที่เลือกต้องแนบ PDF 1 ไฟล์ */
export interface QualificationNode {
  id: string;
  label: string;
  children?: readonly QualificationNode[];
}

export interface QualificationSection {
  id: string;
  title: string;
  /** true = ต้องยืนยันทุกข้อในหมวด */
  requireAll?: boolean;
  items: readonly QualificationNode[];
}

export interface QualificationsField extends FieldBase { type: "qualifications"; sections: readonly QualificationSection[] }

export type FieldDef = TextField | NumberField | DateField | ChoiceField | CheckboxField | RepeaterField | FileField | SignatureField | QualificationsField;

export interface FormStep {
  id: string;
  title: string;
  description?: string;
  groups?: readonly FormGroup[];
  fields: readonly FieldDef[];
}

export interface FormTemplate {
  id: string;
  version: number;
  title: string;
  /** ชื่อแบบฟอร์มกระดาษที่ใช้เป็นต้นแบบ (แสดงในหน้าพิมพ์) */
  paperTitle: readonly string[];
  steps: readonly FormStep[];
  /** กติกาข้ามฟิลด์ เช่น ชั่วโมงรวมต้องไม่น้อยกว่าเกณฑ์ */
  rules?: (answers: FormAnswers, ctx: FormContext) => readonly FormError[];
}

export interface FileValue {
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  /** ภาพย่อ (data URL) สำหรับรูปถ่าย — แสดงในใบสมัคร PDF */
  dataUrl?: string;
  /** reference ไฟล์จริงใน Attachment Adapter (ใบสมัครเก่าไม่มี ref — แสดงเฉพาะชื่อไฟล์) */
  ref?: string;
}

export interface SignatureValue {
  accepted: boolean;
  signedName: string;
  signedAt: string;
  /** ลายเซ็นที่วาด (PNG data URL) */
  image?: string;
}

/** คำตอบข้อคุณสมบัติ: มี key = ผู้สมัครยืนยันข้อนั้น พร้อมไฟล์หลักฐาน */
export type QualificationAnswer = Record<string, { file?: FileValue }>;

export type FieldValue =
  | string
  | number
  | boolean
  | string[]
  | FileValue
  | SignatureValue
  | Record<string, unknown>[]
  | QualificationAnswer
  | null
  | undefined;

export type FormAnswers = Record<string, FieldValue>;

export interface FormError {
  fieldId: string;
  message: string;
}
