import { describe, expect, it } from "vitest";

import { STAFF_NAV_ITEMS } from "./staff-workspace";

describe("Officer workspace navigation", () => {
  it("does not expose the disabled business history feature", () => {
    expect(STAFF_NAV_ITEMS.some((item) => item.href === "/staff/audit")).toBe(false);
    // แต่ละ section ต้องติดกัน — ถ้าสลับกลับมาซ้ำ เมนูจะได้ key ซ้ำ (React warning) และหัวข้อซ้ำ
    const sections = STAFF_NAV_ITEMS.map((item) => item.section?.id ?? "none").filter((id, index, all) => id !== all[index - 1]);
    expect(new Set(sections).size).toBe(sections.length);
    expect(STAFF_NAV_ITEMS.some((item) => item.label === "ประวัติงานธุรกิจ")).toBe(false);
  });

  it("does not expose Activity Transcript after ownership moves to Institution", () => {
    expect(STAFF_NAV_ITEMS.some((item) => item.href === "/staff/activity-transcript")).toBe(false);
    expect(STAFF_NAV_ITEMS.some((item) => item.label === "Activity Transcript")).toBe(false);
  });

  it("does not expose the disabled petitions feature", () => {
    expect(STAFF_NAV_ITEMS.some((item) => item.href === "/staff/requests")).toBe(false);
  });
});
