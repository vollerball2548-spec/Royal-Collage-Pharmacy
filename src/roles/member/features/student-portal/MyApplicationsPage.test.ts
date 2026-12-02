import { describe, expect, it } from "vitest";

import { applicationStatuses } from "@/domain/applications/model";

import { applicationGroupOf, STATUS_FILTERS } from "./MyApplicationsPage";

describe("ใบสมัครของฉัน: แยกหมวดตามหลักสูตร", () => {
  it.each([
    [{ kind: "study", offeringId: "short:x" }, "short"],
    [{ kind: "study", offeringId: "board:วภท." }, "short"],
    [{ kind: "entrance_exam", offeringId: "advanced:วภท." }, "diploma"],
    [{ kind: "entrance_exam", offeringId: "board:วภท." }, "board"],
    [{ kind: "approval_exam", offeringId: "approval:วภท." }, "approval"],
  ] as const)("%o → %s", (application, group) => {
    expect(applicationGroupOf(application)).toBe(group);
  });
});

it("ทุกสถานะอยู่ในหมวดสถานะเดียวพอดี", () => {
  for (const status of applicationStatuses) {
    expect(STATUS_FILTERS.filter((item) => item.statuses.includes(status))).toHaveLength(1);
  }
});
