import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRegistrationPaymentPolicy } from "@/roles/shared/features/finance/registration-payment-settings";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";
import AdminSettingsPage from "./page";

const mocks = vi.hoisted(() => ({
  appendEvent: vi.fn(),
  updatePolicy: vi.fn(),
  updateSettings: vi.fn(),
}));

const olderPolicy = createRegistrationPaymentPolicy({
  term: "2/2568",
  opensAt: "2026-01-16T09:00",
  closesAt: "2026-01-31T16:30",
});

const adminSession: PortalSession = {
  role: "super_admin",
  displayName: "System Admin",
  signedInAt: "2026-08-11T07:30:00Z",
  userId: "super-admin",
  organisation: ORGANISATIONS.system,
  resourceScopes: ["*"],
};

vi.mock("@/providers/mock-db-provider", () => ({
  useMockDb: () => ({
    isLoaded: true,
    settings: {
      admissionOpen: true,
      registrationOpen: true,
      registrationOpensAt: "2026-08-24T09:00:00+07:00",
      registrationClosesAt: "2026-09-30T16:30:00+07:00",
      registrationPaymentPolicies: { [olderPolicy.term]: olderPolicy },
    },
    courseOfferings: [{ term: "2/2569", status: "closed" }, { term: "1/2569", status: "open" }],
    updateRegistrationPaymentPolicy: mocks.updatePolicy,
    updateSettings: mocks.updateSettings,
  }),
}));

vi.mock("@/roles/shared/features/roles/use-portal-session", () => ({
  usePortalSession: () => ({ session: adminSession }),
}));

vi.mock("@/roles/shared/features/audit", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/roles/shared/features/audit")>(),
  useAuditLog: () => ({ isReady: true, appendEvent: mocks.appendEvent }),
}));

const termLabel = "ภาคการศึกษา";
const opensLabel = "วันและเวลาเปิดรับชำระ";
const closesLabel = "วันและเวลาปิดรับชำระปกติ";
const reasonLabel = "เหตุผลการเปลี่ยนแปลง";
const saveLabel = "บันทึกช่วงรับชำระเงิน";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.appendEvent.mockReturnValue({ id: "audit-1" });
});
afterEach(cleanup);

describe("admin registration payment settings", () => {
  it("defaults to an open term and shows the saved dates when an older term is selected", () => {
    render(<AdminSettingsPage />);

    const term = screen.getByLabelText<HTMLInputElement>(termLabel);
    expect(term.value).toBe("1/2569");
    expect(screen.getByLabelText<HTMLInputElement>(opensLabel).value).toBe("");
    expect(screen.getByText("14 วัน")).toBeTruthy();
    expect(screen.getByText("500 บาท")).toBeTruthy();

    fireEvent.change(term, { target: { value: olderPolicy.term } });
    expect(screen.getByLabelText<HTMLInputElement>(opensLabel).value).toBe("2026-01-16T09:00");
    expect(screen.getByLabelText<HTMLInputElement>(closesLabel).value).toBe("2026-01-31T16:30");
  });

  it("audits and saves payment dates for a future term separately from service toggles", () => {
    render(<AdminSettingsPage />);

    fireEvent.change(screen.getByLabelText(termLabel), { target: { value: "1/2570" } });
    fireEvent.change(screen.getByLabelText(opensLabel), { target: { value: "2027-08-24T09:00" } });
    fireEvent.change(screen.getByLabelText(closesLabel), { target: { value: "2027-09-30T16:30" } });
    fireEvent.change(screen.getByLabelText(reasonLabel, { exact: true }), { target: { value: "กำหนดรอบชำระใหม่" } });
    fireEvent.click(screen.getByRole("button", { name: saveLabel }));

    const policy = {
      term: "1/2570",
      opensAt: "2027-08-24T09:00:00+07:00",
      closesAt: "2027-09-30T16:30:00+07:00",
      graceDays: 14,
      lateFee: 500,
    };
    expect(mocks.appendEvent).toHaveBeenCalledWith(expect.objectContaining({
      resource: expect.objectContaining({ id: "registrationPaymentPolicy:1/2570" }),
      before: null,
      after: policy,
      reason: "กำหนดรอบชำระใหม่",
    }));
    expect(mocks.updatePolicy).toHaveBeenCalledWith(policy);
    expect(mocks.updateSettings).not.toHaveBeenCalled();
  });

  it("audits and saves the course registration window, rejecting a close before the open", () => {
    render(<AdminSettingsPage />);
    const opens = screen.getByLabelText<HTMLInputElement>("วันและเวลาเปิดลงทะเบียน");
    const closes = screen.getByLabelText("วันและเวลาปิดลงทะเบียน");
    const save = screen.getByRole("button", { name: "บันทึกช่วงลงทะเบียน" });
    expect(opens.value).toBe("2026-08-24T09:00");

    fireEvent.change(screen.getByLabelText("เหตุผลที่เปลี่ยนช่วงลงทะเบียน"), { target: { value: "เปิดภาค 2" } });
    fireEvent.change(opens, { target: { value: "2026-12-01T09:00" } });
    fireEvent.click(save);
    expect(screen.getByRole("alert").textContent).toContain("ต้องอยู่หลัง");
    expect(mocks.updateSettings).not.toHaveBeenCalled();

    fireEvent.change(closes, { target: { value: "2027-01-31T16:30" } });
    fireEvent.click(save);
    const after = { registrationOpensAt: "2026-12-01T09:00:00+07:00", registrationClosesAt: "2027-01-31T16:30:00+07:00" };
    expect(mocks.appendEvent).toHaveBeenCalledWith(expect.objectContaining({ after, reason: "เปิดภาค 2" }));
    expect(mocks.updateSettings).toHaveBeenCalledWith(after);
  });
});
