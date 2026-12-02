import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ApplySteps, matchesQuery, SearchPicker } from "./SearchPicker";

const items = [
  { id: "a", code: "CPhT-SC-01", title: "การบริบาลทางเภสัชกรรมในผู้ป่วยมะเร็ง" },
  { id: "b", code: "CPhT-SC-03", title: "การตรวจติดตามระดับยาในเลือด", subtitle: "Therapeutic Drug Monitoring" },
];

describe("SearchPicker", () => {
  it("matches by code, Thai title or English subtitle ignoring spaces and case", () => {
    expect(matchesQuery(items[0], "cpht-sc-01")).toBe(true);
    expect(matchesQuery(items[0], "ผู้ป่วย มะเร็ง")).toBe(true);
    expect(matchesQuery(items[1], "drug")).toBe(true);
    expect(matchesQuery(items[1], "มะเร็ง")).toBe(false);
    expect(matchesQuery(items[1], "  ")).toBe(true);
  });

  it("filters the list as the user types and reports the chosen item", () => {
    const onChange = vi.fn();
    render(<SearchPicker id="p" label="หลักสูตร" placeholder="ค้นหา" items={items} value="b" onChange={onChange} />);
    expect(screen.getByText("พบ 2 จาก 2 รายการ")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("หลักสูตร", { selector: "input" }), { target: { value: "มะเร็ง" } });
    expect(screen.getByText("พบ 1 จาก 2 รายการ")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /CPhT-SC-01/ }));
    expect(onChange).toHaveBeenCalledWith("a");
    fireEvent.change(screen.getByLabelText("หลักสูตร", { selector: "input" }), { target: { value: "zzz" } });
    expect(screen.getByText("ไม่พบหลักสูตรที่ตรงกับคำค้น")).toBeTruthy();
  });
});

describe("ApplySteps", () => {
  it("marks the current step and shows the 7-day review as the last stage", () => {
    render(<ApplySteps current={3} />);
    expect(screen.getByText("ชำระเงิน").closest("li")?.getAttribute("aria-current")).toBe("step");
    expect(screen.getByText("รอระบบตรวจสอบ (ไม่เกิน 7 วัน)")).toBeTruthy();
  });
});
