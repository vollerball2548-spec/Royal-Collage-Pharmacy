import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { repeaterRows, validateStep } from "@/domain/forms/evaluate";
import type { FieldValue, FormAnswers, FormStep } from "@/domain/forms/schema";
import { entranceTemplate } from "@/domain/forms/templates";
import { FormRenderer } from "./FormRenderer";

const history = entranceTemplate.steps.find((step) => step.id === "history")!;
const education = history.fields.find((field) => field.id === "education")!;
if (education.type !== "repeater") throw new Error("education ต้องเป็น repeater");

afterEach(cleanup);

/** ร่างที่ไม่มีค่าประวัติเลย (เช่น สร้างก่อนมีขั้นนี้) — ต้องยังกรอกได้ */
function HistoryStep({ initial = {} }: { initial?: FormAnswers }) {
  const [answers, setAnswers] = useState<FormAnswers>(initial);
  return (
    <>
      <FormRenderer step={history as FormStep} answers={answers} context={{}} locked={new Set()} errors={[]} onChange={(id: string, value: FieldValue) => setAnswers((current) => ({ ...current, [id]: value }))} />
      <output data-testid="answers">{JSON.stringify(answers)}</output>
    </>
  );
}

describe("history step with an empty draft", () => {
  it("always shows the fixed education levels and lets the applicant fill them in", () => {
    render(<HistoryStep />);
    expect(screen.getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual(["ปริญญาตรี", "ปริญญาโท", "ปริญญาเอก", "หนังสืออนุมัติ / วุฒิบัตรอื่น"]);
    fireEvent.change(screen.getByLabelText("ปริญญาตรี ชื่อสถานศึกษา / สถาบัน"), { target: { value: "มหาวิทยาลัยทดสอบ" } });
    const saved = JSON.parse(screen.getByTestId("answers").textContent!).education as Record<string, string>[];
    expect(saved).toHaveLength(4);
    expect(saved[0]).toMatchObject({ level: "ปริญญาตรี", institution: "มหาวิทยาลัยทดสอบ" });
  });

  it("adds a work-history entry from an empty list", () => {
    render(<HistoryStep />);
    fireEvent.click(screen.getByRole("button", { name: /เพิ่มตำแหน่งงาน/ }));
    fireEvent.change(screen.getByLabelText(/ตำแหน่ง \/ ระดับ/), { target: { value: "เภสัชกร" } });
    expect(JSON.parse(screen.getByTestId("answers").textContent!).employment).toEqual([{ position: "เภสัชกร" }]);
  });
});

describe("repeaterRows", () => {
  it("keeps saved values on their level and never drops the fixed rows", () => {
    expect(repeaterRows(education, undefined).map((row) => row.level)).toEqual(["ปริญญาตรี", "ปริญญาโท", "ปริญญาเอก", "หนังสืออนุมัติ / วุฒิบัตรอื่น"]);
    expect(repeaterRows(education, [{ level: "ปริญญาโท", institution: "ม.ทดสอบ" }])[1]).toEqual({ level: "ปริญญาโท", institution: "ม.ทดสอบ" });
  });

  it("validates an empty draft per field instead of an unfixable 'at least 1 row' error", () => {
    const ids = validateStep(entranceTemplate, "history", {}, {}).map((error) => error.fieldId);
    expect(ids).toContain("education.0.institution");
    expect(ids).not.toContain("education");
  });
});
