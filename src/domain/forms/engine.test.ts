import { describe, expect, it } from "vitest";

import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { checkedEvidenceItems, evaluateCondition, isRequired, isVisible, validateForm, validateStep, visibleDocumentFields } from "./evaluate";
import { applyAnswerChange, lockedFieldIds, prefillAnswers } from "./prefill";
import type { FieldDef, FormAnswers, FormTemplate, QualificationsField } from "./schema";
import { approvalExamTemplate, courseProposalTemplate, entranceTemplate, studyTemplate } from "./templates";
import { applicantPrefillSource } from "./templates/applicant-fields";

const source = applicantPrefillSource(currentApplicantProfile());

describe("conditions", () => {
  it("evaluates field, context and composite conditions", () => {
    const answers = { a: "x", list: ["1"] };
    const ctx = { collegeCode: "วภท.", creditBank: true };
    expect(evaluateCondition({ field: "a", equals: "x" }, answers, ctx)).toBe(true);
    expect(evaluateCondition({ ctx: "collegeCode", in: ["วภท.", "CPPM"] }, answers, ctx)).toBe(true);
    expect(evaluateCondition({ all: [{ field: "list", truthy: true }, { not: { ctx: "creditBank", equals: false } }] }, answers, ctx)).toBe(true);
    expect(evaluateCondition({ any: [{ field: "a", equals: "y" }, { ctx: "collegeCode", equals: "CPAT" }] }, answers, ctx)).toBe(false);
  });

  it("only requires a field while it is visible", () => {
    const field: FieldDef = { id: "x", type: "text", label: "X", required: true, visibleWhen: { ctx: "show", equals: true } };
    expect(isVisible(field, {}, { show: false })).toBe(false);
    expect(isRequired(field, {}, { show: false })).toBe(false);
    expect(isRequired(field, {}, { show: true })).toBe(true);
  });
});

describe("validation by field type", () => {
  const template: FormTemplate = {
    id: "t", version: 1, title: "T", paperTitle: [],
    steps: [{ id: "s", title: "S", fields: [
      { id: "name", type: "text", label: "ชื่อ", required: true },
      { id: "count", type: "number", label: "จำนวน", min: 2, integer: true },
      { id: "choice", type: "radio", label: "ตัวเลือก", options: [{ value: "a", label: "A" }], required: true },
      { id: "multi", type: "checkbox", label: "หลายข้อ", options: [{ value: "1", label: "1" }, { value: "2", label: "2" }], minSelected: 2 },
      { id: "rows", type: "repeater", label: "รายการ", itemLabel: "แถว", minItems: 1, fields: [{ id: "title", type: "text", label: "ชื่อแถว", required: true }] },
      { id: "doc", type: "file", label: "ไฟล์", documentId: "license", required: true },
      { id: "sign", type: "signature", label: "รับรอง", statement: "...", nameField: "name", required: true },
    ] }],
  };
  const file = { name: "a.pdf", size: 10, type: "application/pdf", uploadedAt: "2026-11-25T00:00:00.000Z" };

  it("reports each problem and accepts a complete form", () => {
    const errors = validateStep(template, "s", { count: 1.5, choice: "z", multi: ["1"], rows: [{ title: "" }] }, {});
    const ids = errors.map((error) => error.fieldId);
    expect(ids).toEqual(expect.arrayContaining(["name", "count", "choice", "multi", "rows.0.title", "doc", "sign"]));
    expect(validateStep(template, "s", {
      name: "ภก.ทดสอบ", count: 3, choice: "a", multi: ["1", "2"], rows: [{ title: "แถว 1" }], doc: file,
      sign: { accepted: true, signedName: "ภก.ทดสอบ", signedAt: "x" },
    }, {})).toEqual([]);
  });

  it("requires the signature name to match the applicant", () => {
    const errors = validateStep(template, "s", { name: "ก", sign: { accepted: true, signedName: "ข", signedAt: "x" } }, {});
    expect(errors.find((error) => error.fieldId === "sign")?.message).toMatch(/ตรงกับ/);
    const spaced = validateStep(template, "s", { name: "ภก.สมชาย ใจดี", sign: { accepted: true, signedName: "ภก. สมชาย  ใจดี", signedAt: "x" } }, {});
    expect(spaced.find((error) => error.fieldId === "sign")).toBeUndefined();
  });

  it("drawn signatures need no typed name, only the drawing", () => {
    const drawn = { ...template, steps: template.steps.map((step) => ({ ...step, fields: step.fields.map((field) => (field.type === "signature" ? { ...field, draw: true } : field)) })) };
    const sign = { accepted: true, signedName: "", signedAt: "x" };
    expect(validateStep(drawn, "s", { name: "ก", sign }, {}).find((error) => error.fieldId === "sign")?.message).toMatch(/ลายมือชื่อดิจิทัล/);
    expect(validateStep(drawn, "s", { name: "ก", sign: { ...sign, image: "data:image/png;base64,AA==" } }, {}).find((error) => error.fieldId === "sign")).toBeUndefined();
  });
});

describe("prefill from the Pharmacy Council profile", () => {
  it("fills locked registry fields and refuses edits to them", () => {
    const answers = prefillAnswers(entranceTemplate, source, { fullName: "แก้เอง", mobilePhone: "0899999999" });
    expect(answers.fullName).toBe(source.fullName);
    expect(answers.mobilePhone).toBe("0899999999");
    expect(lockedFieldIds(entranceTemplate).has("citizenId")).toBe(true);
    expect(applyAnswerChange(entranceTemplate, answers, "licenseNumber", "ภ.00000").licenseNumber).toBe(source.licenseNumber);
    expect(applyAnswerChange(entranceTemplate, answers, "workplace", "รพ.ทดสอบ").workplace).toBe("รพ.ทดสอบ");
  });
});

describe("form templates", () => {
  it("asks for 500 patient-care hours only for pharmacotherapy and PGx", () => {
    const ids = (collegeCode: string) => visibleDocumentFields(entranceTemplate, {}, { collegeCode }).map((field) => field.documentId);
    expect(ids("วภท.")).toContain("patient_care_500h");
    expect(ids("CPPM")).toContain("patient_care_500h");
    expect(ids("CPAT")).not.toContain("patient_care_500h");
  });

  const qualificationField = (code: string) => approvalExamTemplate(code).steps.find((step) => step.id === "qualifications")!.fields.find((field) => field.type === "qualifications") as QualificationsField;

  it("builds the approval-exam qualification hierarchy from the chosen college", () => {
    // คุณสมบัติทั่วไปเรื่องใบอนุญาตตรวจจากทะเบียนสภาฯ — ไม่อยู่ในฟอร์มให้แนบหลักฐาน
    expect(qualificationField("CIPT").sections.map((section) => section.id)).toEqual(["college"]);
    expect(qualificationField("CIPT").sections[0].items.some((item) => item.children?.length)).toBe(true);
    expect(qualificationField("CPPM").sections).toEqual([]);
  });

  it("validates a prefilled approval form except what the applicant must add", () => {
    const template = approvalExamTemplate("วภท.");
    const answers = prefillAnswers(template, source);
    const ids = validateForm(template, answers, { collegeCode: "วภท." }).map((error) => error.fieldId);
    expect(ids).toEqual(expect.arrayContaining(["doc_photo", "declaration"]));
    // ที่อยู่ที่ทำงาน/ที่อยู่ปัจจุบันเติมจากโปรไฟล์แล้ว (ที่อยู่ตัวอย่างเมื่อโปรไฟล์ยังไม่มี)
    expect(ids).not.toContain("workplaceHouseNo");
    expect(ids.filter((id) => id.startsWith("qualifications"))).toEqual([]);
    expect(ids).not.toContain("fullName");
  });

  it("keeps only the photo and documents outside the qualification form on the approval documents step", () => {
    const documents = approvalExamTemplate("CIPT").steps.find((step) => step.id === "documents")!.fields.map((field) => field.id);
    expect(documents).toEqual(["doc_photo", "doc_name_change"]);
  });

  it("groups the approval form like the paper form and keeps error messages specific", () => {
    const step = approvalExamTemplate("วภท.").steps[0];
    const groupIds = new Set(step.groups?.map((group) => group.id));
    expect([...groupIds]).toEqual(["program", "person", "work", "contact"]);
    expect(step.fields.every((field) => field.group && groupIds.has(field.group))).toBe(true);
    expect(step.fields.find((field) => field.id === "contactHouseNo")?.label).toBe("เลขที่");
    const errors = validateStep(approvalExamTemplate("วภท."), "personal", {}, {});
    expect(errors.find((error) => error.fieldId === "contactHouseNo")?.message).toMatch(/ที่อยู่ปัจจุบันที่ติดต่อได้: เลขที่/);
    const copy = step.groups?.find((group) => group.id === "contact")?.copy;
    expect(copy?.from.contactPostalCode).toBe("workplacePostalCode");
  });

  it("study and entrance forms ask for photo and consent, never a licence copy, plus round-configured documents", () => {
    for (const template of [studyTemplate, entranceTemplate]) {
      const ids = (ctx: Record<string, boolean | string>) => visibleDocumentFields(template, {}, ctx).map((field) => field.documentId);
      expect(ids({})).toEqual(expect.arrayContaining(["photo", "consent"]));
      expect(ids({})).not.toContain("license");
      expect(ids({})).not.toContain("recommendation");
      expect(ids({ doc_recommendation: true })).toContain("recommendation");
    }
    expect(entranceTemplate.steps.map((step) => step.id)).toEqual(["personal", "history", "documents", "confirm"]);
  });

  it("applies the announcement template's cross-field minimums to course proposals", () => {
    const template = courseProposalTemplate([{ value: "วภท.", label: "วภท." }]);
    const errors = template.rules!({ capacityPerRound: 10, theoryCredits: 2, practiceCredits: 14, topics: [{ topic: "a", hours: 10, instructor: "b" }], computers: 1 }, { collegeCode: "วภท." });
    expect(errors.map((error) => error.message).join(" ")).toMatch(/ชั่วโมงบรรยายรวม 10/);
    expect(errors.map((error) => error.message).join(" ")).toMatch(/คอมพิวเตอร์ต้องมีอย่างน้อย 4/);
  });
});

describe("qualification evidence", () => {
  const field: QualificationsField = {
    id: "q", type: "qualifications", label: "คุณสมบัติ", required: true,
    sections: [
      { id: "general", title: "ทั่วไป", requireAll: true, items: [{ id: "g1", label: "ข้อทั่วไป" }] },
      { id: "college", title: "เฉพาะ", items: [{ id: "c1", label: "ผลงาน", children: [{ id: "c1a", label: "บทความ" }, { id: "c1b", label: "ตำรา" }] }] },
    ],
  };
  const template: FormTemplate = { id: "t", version: 1, title: "T", paperTitle: [], steps: [{ id: "s", title: "S", fields: [field] }] };
  const pdf = { name: "a.pdf", size: 10, type: "application/pdf", uploadedAt: "x" };
  const errors = (value: unknown) => validateStep(template, "s", { q: value as FormAnswers[string] }, {}).map((error) => error.message);

  it("requires every general item, a child under a chosen parent, and one PDF per chosen item", () => {
    expect(errors({}).join()).toMatch(/ต้องยืนยันข้อ "ข้อทั่วไป"/);
    expect(errors({ g1: {} }).join()).toMatch(/แนบไฟล์ PDF/);
    expect(errors({ g1: { file: { ...pdf, name: "a.jpg", type: "image/jpeg" } } }).join()).toMatch(/ต้องเป็นไฟล์ PDF/);
    expect(errors({ g1: { file: pdf }, c1: {} }).join()).toMatch(/เลือกข้อย่อยอย่างน้อย 1 ข้อ/);
    expect(errors({ g1: { file: pdf }, c1: {}, c1a: {} }).join()).toMatch(/บทความ/);
    expect(errors({ g1: { file: pdf }, c1: {}, c1a: { file: pdf } })).toEqual([]);
  });

  it("lists only chosen leaf items as evidence", () => {
    expect(checkedEvidenceItems(field, { g1: { file: pdf }, c1: {}, c1b: {} }).map((item) => item.node.id)).toEqual(["g1", "c1b"]);
  });
});

describe("digital signature and file types", () => {
  const template: FormTemplate = {
    id: "t", version: 1, title: "T", paperTitle: [],
    steps: [{ id: "s", title: "S", fields: [
      { id: "name", type: "text", label: "ชื่อ" },
      { id: "sign", type: "signature", label: "รับรอง", statement: "...", nameField: "name", required: true, draw: true },
      { id: "photo", type: "file", label: "รูปถ่าย", documentId: "photo", accept: "image" },
    ] }],
  };

  it("needs the drawn signature when the field asks for it, and an image for the photo", () => {
    const base = { name: "ก", sign: { accepted: true, signedName: "ก", signedAt: "x" } };
    expect(validateStep(template, "s", base, {}).map((error) => error.message).join()).toMatch(/ลายมือชื่อดิจิทัล/);
    expect(validateStep(template, "s", { ...base, sign: { ...base.sign, image: "data:image/png;base64,AA==" } }, {})).toEqual([]);
    expect(validateStep(template, "s", { ...base, sign: { ...base.sign, image: "x" }, photo: { name: "a.pdf", size: 1, type: "application/pdf", uploadedAt: "x" } }, {}).map((error) => error.fieldId)).toEqual(["photo"]);
  });
});
