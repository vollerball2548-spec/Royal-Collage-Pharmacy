import { describe, expect, it } from "vitest";
import {
  createRegistrationPaymentPolicy,
  formatRegistrationPaymentLocalDateTime,
  getRegistrationPaymentPolicy,
  normalizeRegistrationPaymentPolicies,
} from "./registration-payment-settings";

const firstTerm = {
  term: "1/2569",
  opensAt: "2026-08-24T09:00",
  closesAt: "2026-09-30T16:30",
};

describe("registration payment settings", () => {
  it("uses Bangkok wall time and fixes the grace period and late fee", () => {
    const policy = createRegistrationPaymentPolicy(firstTerm);

    expect(policy).toEqual({
      term: "1/2569",
      opensAt: "2026-08-24T09:00:00+07:00",
      closesAt: "2026-09-30T16:30:00+07:00",
      graceDays: 14,
      lateFee: 500,
    });
    expect(formatRegistrationPaymentLocalDateTime("2026-08-23T18:00:10Z")).toBe("2026-08-24T01:00:10");
    expect(formatRegistrationPaymentLocalDateTime(policy.closesAt)).toBe("2026-09-30T16:30:00");
  });

  it.each([
    "2026-09-31T16:30",
    "2026-09-30T24:00",
    "2026-08-24T09:00",
    "2026-08-23T16:30",
    "",
  ])("rejects an invalid or non-increasing close date (%s)", (closesAt) => {
    expect(() => createRegistrationPaymentPolicy({ ...firstTerm, closesAt })).toThrow();
  });

  it("accepts only the first and second semesters and normalizes surrounding whitespace", () => {
    expect(() => createRegistrationPaymentPolicy({ ...firstTerm, term: "การศึกษาภาคต้น" })).toThrow();
    expect(() => createRegistrationPaymentPolicy({ ...firstTerm, term: "3/2569" })).toThrow();
    expect(createRegistrationPaymentPolicy({ ...firstTerm, term: " 1 / 2569 " }).term).toBe("1/2569");
    expect(createRegistrationPaymentPolicy({ ...firstTerm, term: "2/2569" }).term).toBe("2/2569");
  });

  it("looks up only the requested term and handles settings saved before policies existed", () => {
    const existing = createRegistrationPaymentPolicy(firstTerm);
    const future = createRegistrationPaymentPolicy({
      term: "2/2569",
      opensAt: "2027-01-08T09:00",
      closesAt: "2027-01-31T16:30",
    });
    const policies = normalizeRegistrationPaymentPolicies(JSON.parse(JSON.stringify({
      [existing.term]: existing,
      [future.term]: future,
    })));

    expect(getRegistrationPaymentPolicy(policies, " 1 / 2569 ")).toEqual(existing);
    expect(getRegistrationPaymentPolicy(policies, "2/2569")).toEqual(future);
    expect(getRegistrationPaymentPolicy(policies, "1/2570")).toBeUndefined();
    expect(getRegistrationPaymentPolicy(undefined, "1/2569")).toBeUndefined();
    expect(normalizeRegistrationPaymentPolicies(undefined)).toEqual({});
  });

  it("discards corrupt windows and restores the fixed policy values on load", () => {
    const existing = createRegistrationPaymentPolicy(firstTerm);
    const policies = normalizeRegistrationPaymentPolicies({
      "1/2569": { ...existing, graceDays: 1, lateFee: 100 },
      "2/2569": existing,
      "1/2570": { ...existing, term: "1/2570", closesAt: "2026-09-30T16:30:00" },
      "2/2570": { ...existing, term: "2/2570", closesAt: "2026-09-31T16:30:00+07:00" },
    });

    expect(policies).toEqual({ "1/2569": existing });
  });
});
