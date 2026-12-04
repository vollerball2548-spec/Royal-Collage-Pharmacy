import { describe, expect, it } from "vitest";

import { INSTITUTION_NAV_ITEMS } from "./institution-workspace";

describe("Institution workspace navigation", () => {
  it("groups Institution work in a clear operational order", () => {
    expect(INSTITUTION_NAV_ITEMS.map((item) => ({
      href: item.href,
      section: item.section?.label ?? null,
    }))).toEqual([
      { href: "/institution/dashboard", section: null },
      { href: "/institution/courses", section: "การเรียนการสอน" },
      { href: "/institution/teachers", section: "การเรียนการสอน" },
      { href: "/institution/assignments", section: "การเรียนการสอน" },
      { href: "/institution/students", section: "ผู้เรียนและผลการศึกษา" },
      { href: "/institution/registrations", section: "ผู้เรียนและผลการศึกษา" },
      { href: "/institution/results", section: "ผู้เรียนและผลการศึกษา" },
      { href: "/institution/activity-transcript", section: "ผู้เรียนและผลการศึกษา" },
      { href: "/institution/work-queue", section: "งานรับสมัคร" },
      { href: "/institution/rounds", section: "งานรับสมัคร" },
      { href: "/institution/applications", section: "งานรับสมัคร" },
      { href: "/institution/short-course-proposals", section: "งานรับสมัคร" },
      { href: "/institution/admissions", section: "งานรับสมัคร" },
      { href: "/institution/admission-exams", section: "งานรับสมัคร" },
      { href: "/institution/admission-results", section: "งานรับสมัคร" },
      { href: "/institution/finance", section: "งานสนับสนุน" },
    ]);
  });

  it("labels exam rounds and results as view-only (rounds are managed by Royal College staff)", () => {
    const labels = INSTITUTION_NAV_ITEMS.map((item) => item.label);
    expect(labels).toContain("รอบสอบของสถาบัน");
    expect(labels).toContain("ผลสอบของสถาบัน");
    expect(labels).not.toContain("เปิดสอบ");
    expect(labels).not.toContain("ประกาศผลสอบ");
  });

  it("exposes Activity Transcript in the Institution workspace", () => {
    expect(INSTITUTION_NAV_ITEMS).toContainEqual(expect.objectContaining({
      href: "/institution/activity-transcript",
      label: "Activity Transcript",
    }));
  });
});
