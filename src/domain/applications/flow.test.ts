import { describe, expect, it } from "vitest";

import { applicationFlowLabels } from "./flow";

describe("application flow labels (จำนวนขั้นตอนการสมัคร)", () => {
  it("adds the extraordinary-membership step only for Credit Bank", () => {
    expect(applicationFlowLabels("study", false)).toEqual(["สมัครไปยังสถาบันฝึกอบรม", "ชำระค่าลงทะเบียน", "ตรวจเอกสาร / ประธานวิทยาลัยอนุมัติ", "ฝึกอบรม ณ สถาบันฝึกอบรม", "สำเร็จการฝึกอบรม / ประกาศรับรอง"]);
    expect(applicationFlowLabels("study", true)).toHaveLength(6);
    expect(applicationFlowLabels("entrance_exam", false)).toHaveLength(7);
    expect(applicationFlowLabels("approval_exam", false)).toHaveLength(6);
  });
});
