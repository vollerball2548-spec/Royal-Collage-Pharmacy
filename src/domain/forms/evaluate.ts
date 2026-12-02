import type {
  Condition,
  FieldDef,
  FieldValue,
  FileValue,
  FormAnswers,
  FormContext,
  FormError,
  FormTemplate,
  QualificationAnswer,
  QualificationNode,
  QualificationsField,
  SignatureValue,
} from "./schema";

export function evaluateCondition(condition: Condition | undefined, answers: FormAnswers, ctx: FormContext): boolean {
  if (!condition) return true;
  if ("all" in condition) return condition.all.every((item) => evaluateCondition(item, answers, ctx));
  if ("any" in condition) return condition.any.some((item) => evaluateCondition(item, answers, ctx));
  if ("not" in condition) return !evaluateCondition(condition.not, answers, ctx);
  const value: unknown = "field" in condition ? answers[condition.field] : ctx[condition.ctx];
  if ("equals" in condition) return value === condition.equals;
  if ("in" in condition) return condition.in.includes(value);
  return Boolean(value) && !(Array.isArray(value) && value.length === 0);
}

export function isVisible(field: FieldDef, answers: FormAnswers, ctx: FormContext) {
  return evaluateCondition(field.visibleWhen, answers, ctx);
}

export function isRequired(field: FieldDef, answers: FormAnswers, ctx: FormContext) {
  if (!isVisible(field, answers, ctx)) return false;
  if (field.required === undefined || field.required === false) return false;
  if (field.required === true) return true;
  return evaluateCondition(field.required, answers, ctx);
}

export function isFileValue(value: unknown): value is FileValue {
  return Boolean(value) && typeof value === "object" && typeof (value as FileValue).name === "string" && typeof (value as FileValue).size === "number";
}

export function isSignatureValue(value: unknown): value is SignatureValue {
  return Boolean(value) && typeof value === "object" && typeof (value as SignatureValue).signedName === "string";
}

export function isQualificationAnswer(value: unknown): value is QualificationAnswer {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value) && !isFileValue(value) && !isSignatureValue(value);
}

export function isPdf(file: FileValue) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function flattenNodes(nodes: readonly QualificationNode[]): QualificationNode[] {
  return nodes.flatMap((node) => [node, ...flattenNodes(node.children ?? [])]);
}

/** ข้อที่ผู้สมัครยืนยันและต้องมีไฟล์ (ข้อที่ไม่มีข้อย่อย) — ใช้สร้างรายการเอกสารให้เจ้าหน้าที่ตรวจ */
export function checkedEvidenceItems(field: QualificationsField, value: FieldValue) {
  const answer = isQualificationAnswer(value) ? value : {};
  return field.sections.flatMap((section) => flattenNodes(section.items))
    .filter((node) => !node.children?.length && answer[node.id])
    .map((node) => ({ node, file: answer[node.id]?.file }));
}

function qualificationErrors(field: QualificationsField, value: FieldValue, id: string): FormError[] {
  const answer = isQualificationAnswer(value) ? value : {};
  const errors: FormError[] = [];
  const check = (node: QualificationNode) => {
    if (!answer[node.id]) return;
    if (node.children?.length) {
      if (!node.children.some((child) => answer[child.id])) errors.push({ fieldId: `${id}.${node.id}`, message: `"${node.label}": เลือกข้อย่อยอย่างน้อย 1 ข้อ` });
      node.children.forEach(check);
      return;
    }
    const file = answer[node.id]?.file;
    if (!file) errors.push({ fieldId: `${id}.${node.id}`, message: `แนบไฟล์ PDF หลักฐานของข้อ "${node.label}"` });
    else if (!isPdf(file)) errors.push({ fieldId: `${id}.${node.id}`, message: `หลักฐานของข้อ "${node.label}" ต้องเป็นไฟล์ PDF` });
  };
  for (const section of field.sections) {
    if (section.requireAll) {
      for (const node of section.items) if (!answer[node.id]) errors.push({ fieldId: `${id}.${node.id}`, message: `${section.title}: ต้องยืนยันข้อ "${node.label}"` });
    }
    section.items.forEach(check);
  }
  return errors;
}

function isEmpty(value: FieldValue) {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "boolean") return value === false;
  return false;
}

/**
 * แถวของ repeater — แบบแถวคงที่ (fixedItems เช่น ระดับการศึกษา) ใช้แถวตามแม่แบบเสมอแล้วเติมค่าที่บันทึกไว้
 * ร่างที่ยังไม่มีค่า (เช่นสร้างก่อนมีขั้นนี้ หรือโปรไฟล์ไม่มีข้อมูล) จึงยังกรอกได้ ไม่ใช่ตารางว่างที่เพิ่มแถวไม่ได้
 */
export function repeaterRows(field: Extract<FieldDef, { type: "repeater" }>, value: FieldValue): Record<string, unknown>[] {
  const rows = Array.isArray(value) ? value as Record<string, unknown>[] : [];
  if (!field.fixedItems?.length) return rows;
  const key = Object.keys(field.fixedItems[0])[0];
  return field.fixedItems.map((fixed) => ({ ...(rows.find((row) => row[key] === fixed[key]) ?? {}), ...fixed }));
}

function nameOf(field: FieldDef) {
  return field.errorLabel ?? field.label;
}

function fieldErrors(field: FieldDef, value: FieldValue, answers: FormAnswers, ctx: FormContext, prefix = ""): FormError[] {
  const id = `${prefix}${field.id}`;
  if (!isVisible(field, answers, ctx)) return [];
  const required = isRequired(field, answers, ctx);
  if (field.type === "signature") {
    if (!required && !value) return [];
    const expected = String(answers[field.nameField] ?? "").trim();
    if (!isSignatureValue(value) || !value.accepted) return [{ fieldId: id, message: `กรุณายืนยัน "${nameOf(field)}"` }];
    // แบบวาดลายเซ็น: ไม่ต้องพิมพ์ชื่อ (ระบบใส่ชื่อผู้สมัครให้) · แบบพิมพ์ชื่อ: ไม่สนช่องว่าง "ภก. สมชาย ใจดี" = "ภก.สมชาย  ใจดี"
    if (!field.draw && value.signedName.replace(/\s+/g, "") !== expected.replace(/\s+/g, "")) return [{ fieldId: id, message: `กรุณาพิมพ์ชื่อให้ตรงกับ "${expected}"` }];
    if (field.draw && !value.image) return [{ fieldId: id, message: "กรุณาลงลายมือชื่อดิจิทัลในช่องลายเซ็น" }];
    return [];
  }
  if (field.type === "qualifications") return qualificationErrors(field, value, id);
  if (field.type === "repeater") {
    const rows = repeaterRows(field, value);
    const errors: FormError[] = [];
    const min = field.minItems ?? (required ? 1 : 0);
    if (rows.length < min) errors.push({ fieldId: id, message: `${nameOf(field)}: ต้องมีอย่างน้อย ${min} รายการ` });
    rows.forEach((row, index) => {
      field.fields.forEach((child) => {
        errors.push(...fieldErrors(child, row[child.id] as FieldValue, { ...answers, ...(row as FormAnswers) }, ctx, `${id}.${index}.`));
      });
    });
    return errors;
  }
  if (isEmpty(value)) return required ? [{ fieldId: id, message: `กรุณากรอก "${nameOf(field)}"` }] : [];
  if (field.type === "number") {
    const number = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(number)) return [{ fieldId: id, message: `"${nameOf(field)}" ต้องเป็นตัวเลข` }];
    if (field.integer && !Number.isInteger(number)) return [{ fieldId: id, message: `"${nameOf(field)}" ต้องเป็นจำนวนเต็ม` }];
    if (field.min !== undefined && number < field.min) return [{ fieldId: id, message: `"${nameOf(field)}" ต้องไม่น้อยกว่า ${field.min}` }];
  }
  if ((field.type === "text" || field.type === "textarea") && field.pattern && typeof value === "string" && !new RegExp(field.pattern.regex).test(value.trim())) {
    return [{ fieldId: id, message: field.pattern.message }];
  }
  if ((field.type === "select" || field.type === "radio") && !field.options.some((option) => option.value === value)) {
    return [{ fieldId: id, message: `"${nameOf(field)}" ไม่อยู่ในตัวเลือก` }];
  }
  if (field.type === "checkbox" && field.options && Array.isArray(value) && field.minSelected && value.length < field.minSelected) {
    return [{ fieldId: id, message: `"${nameOf(field)}" ต้องเลือกอย่างน้อย ${field.minSelected} ข้อ` }];
  }
  if (field.type === "file" && !isFileValue(value)) return [{ fieldId: id, message: `กรุณาแนบ "${nameOf(field)}"` }];
  if (field.type === "file" && isFileValue(value) && field.accept === "pdf" && !isPdf(value)) return [{ fieldId: id, message: `"${nameOf(field)}" ต้องเป็นไฟล์ PDF` }];
  if (field.type === "file" && isFileValue(value) && field.accept === "image" && !value.type.startsWith("image/")) return [{ fieldId: id, message: `"${nameOf(field)}" ต้องเป็นไฟล์รูปภาพ` }];
  return [];
}

export function validateStep(template: FormTemplate, stepId: string, answers: FormAnswers, ctx: FormContext): FormError[] {
  const step = template.steps.find((item) => item.id === stepId);
  if (!step) return [];
  return step.fields.flatMap((field) => fieldErrors(field, answers[field.id], answers, ctx));
}

/** ตรวจทั้งฟอร์ม + กติกาข้ามฟิลด์ของ template */
export function validateForm(template: FormTemplate, answers: FormAnswers, ctx: FormContext): FormError[] {
  return [
    ...template.steps.flatMap((step) => validateStep(template, step.id, answers, ctx)),
    ...(template.rules?.(answers, ctx) ?? []),
  ];
}

export function allFields(template: FormTemplate): FieldDef[] {
  return template.steps.flatMap((step) => [...step.fields]);
}

/** ฟิลด์แนบไฟล์ที่มองเห็นได้ → ใช้สร้าง document checklist ต่อใบสมัคร */
export function visibleDocumentFields(template: FormTemplate, answers: FormAnswers, ctx: FormContext) {
  return allFields(template).filter((field): field is Extract<FieldDef, { type: "file" }> => field.type === "file" && isVisible(field, answers, ctx));
}
