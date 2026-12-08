import { describe, expect, it } from "vitest";

import { isLicenseUsable } from "@/domain/applications/model";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { MockCouncilRegistryAdapter, parseLicenseNumber } from "./registry";
import { MockNotificationAdapter, NOTIFICATION_OUTBOX_KEY } from "../notifications/adapter";

describe("council registry lookup", () => {
  it("splits the ภ. prefix from the digits", () => {
    expect(parseLicenseNumber("ภ.12345")).toEqual({ prefix: "ภ.", digits: "12345" });
    expect(parseLicenseNumber(" ภ 12345 ")).toEqual({ prefix: "ภ.", digits: "12345" });
    expect(parseLicenseNumber("12345")).toEqual({ prefix: "ภ.", digits: "12345" });
    expect(parseLicenseNumber("ภ.12a45")).toBeUndefined();
    expect(parseLicenseNumber("")).toBeUndefined();
  });

  it("finds only the signed-in member's own licence", async () => {
    const registry = new MockCouncilRegistryAdapter();
    const own = parseLicenseNumber(currentApplicantProfile().license.licenseNumber)!;
    expect((await registry.lookup(own.digits)).status).toBe("found");
    expect((await registry.lookup(`${own.digits}9`)).status).toBe("not_found");
    expect((await registry.lookup("abc")).status).toBe("invalid");
  });

  it("attaches the council verification and blocks suspended licences", async () => {
    const own = currentApplicantProfile().license.licenseNumber;
    const ok = await new MockCouncilRegistryAdapter().lookup(own);
    expect(ok.status === "found" && ok.verification).toMatchObject({ status: "verified", licenseStatus: "active", suspended: false, source: "mock" });
    expect(ok.status === "found" && isLicenseUsable(ok.verification)).toBe(true);

    const suspended = await new MockCouncilRegistryAdapter(currentApplicantProfile, {
      name: "stub",
      verify: async () => ({ status: "verified", licenseStatus: "suspended", suspended: true, checkedAt: "2026-01-01T00:00:00.000Z", source: "stub" }),
    }).lookup(own);
    expect(suspended.status === "found" && isLicenseUsable(suspended.verification)).toBe(false);
  });
});

describe("mock notification adapter", () => {
  it("records sent mail in the outbox and refuses a missing recipient", async () => {
    const values = new Map<string, string>();
    const adapter = new MockNotificationAdapter({ getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); } }, () => "2026-11-26T00:00:00.000Z");
    await adapter.send({ to: "a@example.test", subject: "s", body: "b", reference: "r" });
    expect(JSON.parse(values.get(NOTIFICATION_OUTBOX_KEY)!)).toEqual([expect.objectContaining({ to: "a@example.test", adapter: "mock-email" })]);
    await expect(adapter.send({ to: " ", subject: "s", body: "b", reference: "r" })).rejects.toThrow();
  });
});
