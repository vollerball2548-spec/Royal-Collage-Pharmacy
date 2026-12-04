import { describe, expect, it } from "vitest";

import { applicationFlowLabels } from "./flow";

describe("application flow labels (จำนวนขั้นตอนการสมัคร)", () => {
  it("adds the extraordinary-membership step only for Credit Bank", () => {
    expect(applicationFlowLabels("study", false)).toEqual(["สมัครไปยังสถาบันฝึกอบรม", "ชำระค่าลงทะเบียน", "เจ้าหน้าที่ตรวจเอกสารและการชำระเงิน", "ประธานวิทยาลัยพิจารณาอนุมัติ", "สอบคัดเลือก (เฉพาะสถาบันที่กำหนด)", "ฝึกอบรม ณ สถาบันฝึกอบรม", "สำเร็จการฝึกอบรม / ประกาศรับรอง"]);
    expect(applicationFlowLabels("study", true)).toHaveLength(8);
    expect(applicationFlowLabels("entrance_exam", false)).toHaveLength(8);
    expect(applicationFlowLabels("approval_exam", false)).toHaveLength(7);
  });
});
