import { describe, expect, it } from "vitest";

import { registryQueue } from "./follow-up";
import { ledgerPaidTotals, paymentLedger } from "./ledger";
import type { Application, PaymentRecord } from "./model";
import { countByTask, workQueue, workTaskOf } from "./work-queue";

const paid = (purpose: PaymentRecord["purpose"], amount: number, processedAt: string): PaymentRecord => ({
  purpose, amount, reference: `REF-${purpose}`, chargeId: `MOCK-${purpose}`, adapter: "mock", status: "paid", processedAt,
});

function app(id: string, patch: Partial<Application>): Application {
  return {
    id, kind: "entrance_exam", status: "under_review", applicantId: `m-${id}`, applicantName: `ผู้สมัคร ${id}`, offeringTitle: "หลักสูตรทดสอบ",
    licenseNumber: "ภ.00000", collegeCode: "CPAT", answers: {}, documents: [], payments: [], history: [], fees: {}, context: {},
    ...patch,
  } as Application;
}

describe("paymentLedger", () => {
  it("อ่านรายการจาก application.payments และเพิ่มยอดค้างชำระของสถานะปัจจุบัน", () => {
    const rows = paymentLedger([
      app("A", { kind: "study", status: "membership_pending", context: { creditBank: true }, payments: [paid("application_fee", 2000, "2026-11-01T00:00:00.000Z")] }),
      app("B", { status: "awaiting_payment", fees: {} }),
    ]);
    expect(rows.map((row) => [row.applicationId, row.purpose, row.status, row.amount])).toEqual([
      ["A", "membership", "due", 1000],
      ["B", "application_fee", "due", 1000], // ยังไม่มีอัตราในประกาศ → อัตราตัวอย่างของระบบเดโม่
      ["A", "application_fee", "paid", 2000],
    ]);
    expect(ledgerPaidTotals(rows)).toEqual({ application_fee: 2000 });
  });

  it("ใบที่ชำระค่าสมาชิกแล้วไม่แสดงยอดค้างซ้ำ", () => {
    const rows = paymentLedger([app("A", { kind: "study", status: "membership_pending", payments: [paid("membership", 1000, "2026-11-02T00:00:00.000Z")] })]);
    expect(rows.filter((row) => row.status === "due")).toEqual([]);
  });
});

describe("workQueue", () => {
  it("จัดงานตามสถานะจริงของใบสมัคร", () => {
    expect(workTaskOf(app("1", { status: "under_review" }))).toBe("review");
    expect(workTaskOf(app("2", { status: "needs_revision" }))).toBe("revision");
    expect(workTaskOf(app("3", { status: "eligible" }))).toBe("selection");
    expect(workTaskOf(app("3", { status: "eligible", institutionResult: { decision: "passed", at: "2026-11-01T00:00:00.000Z", by: "สถาบัน" } }))).toBe("result");
    expect(workTaskOf(app("4", { kind: "approval_exam", status: "passed" }))).toBe("propose_result");
    expect(workTaskOf(app("4", { kind: "approval_exam", status: "passed", resultProposal: { at: "2026-11-01T00:00:00.000Z", by: "วิทยาลัย" } }))).toBe("council");
    expect(workTaskOf(app("5", { kind: "study", status: "membership_pending" }))).toBe("payment");
    expect(workTaskOf(app("6", { kind: "study", status: "membership_pending", payments: [paid("membership", 1000, "2026-11-02T00:00:00.000Z")] }))).toBe("registry");
    expect(workTaskOf(app("7", { status: "completed" }))).toBeUndefined();
  });

  it("กรองเฉพาะงานที่บทบาทนั้นเห็น และนับตรงกับคิวขึ้นทะเบียน", () => {
    const applications = [
      app("1", { status: "under_review" }),
      app("3", { status: "eligible" }),
      app("6", { kind: "study", status: "membership_pending", payments: [paid("membership", 1000, "2026-11-02T00:00:00.000Z")] }),
    ];
    expect(workQueue(applications, ["review", "revision", "payment"]).map((item) => item.application.id)).toEqual(["1"]);
    const counts = countByTask(workQueue(applications));
    expect(counts).toMatchObject({ review: 1, selection: 1, registry: 1, council: 0 });
    expect(registryQueue(applications).filter((item) => item.status === "ready")).toHaveLength(counts.registry);
  });
});
