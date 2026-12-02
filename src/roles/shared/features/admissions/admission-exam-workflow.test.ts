import { describe, expect, it } from "vitest";

import type { Admission } from "@/providers/mock-db-provider";
import type { ScopedAcademicActor } from "@/roles/shared/features/academic";

import {
  createAdmissionExamRound,
  closeAdmissionExamRound,
  eligibleAdmissionExamCandidates,
  openAdmissionExamRound,
  publishAdmissionExamResults,
  reviseAdmissionExamResult,
  saveAdmissionExamResultDraft,
  type AdmissionExamMode,
} from "./admission-exam-workflow";

const INSTITUTION_ID = "org-inst-siriraj";

// มติล่าสุด: รอบสอบจัดการโดยเจ้าหน้าที่ราชวิทยาลัยส่วนกลางเท่านั้น
const actor: ScopedAcademicActor = {
  userId: "staff-001",
  userName: "เจ้าหน้าที่ราชวิทยาลัยทดสอบ",
  role: "royal_college_staff",
  organisationId: "org-royal-college",
  resourceScopes: ["staff:central"],
};
const institutionAdmin: ScopedAcademicActor = {
  userId: "institution-admin-001",
  userName: "ผู้ดูแลสถาบันทดสอบ",
  role: "institution_admin",
  organisationId: INSTITUTION_ID,
  resourceScopes: [`institution:${INSTITUTION_ID}`],
};
const collegeStaff: ScopedAcademicActor = {
  userId: "college-staff-001",
  userName: "เจ้าหน้าที่วิทยาลัยทดสอบ",
  role: "institution_admin",
  organisationId: "org-college-vpt",
  resourceScopes: ["institution:org-college-vpt"],
};

function admission(overrides: Partial<Admission> = {}): Admission {
  return {
    id: "APP-STUDY-001",
    name: "ภก. ผู้สมัคร ทดสอบ",
    license: "ภ.12345",
    program: "เภสัชบำบัด",
    date: "24 มิ.ย. 2569",
    institutionId: INSTITUTION_ID,
    applicationType: "study",
    status: "approved",
    documents: [],
    documentStatus: "complete",
    licenseStatus: "active",
    licenseCheckedAt: "2026-08-11T07:30:00.000Z",
    ...overrides,
  };
}

function draft(candidateAdmissionIds = ["APP-STUDY-001"]) {
  return {
    title: "การสอบคัดเลือก ปีการศึกษา 2569",
    program: "เภสัชบำบัด",
    modes: ["written", "bedside"] as AdmissionExamMode[],
    startsAt: "2026-10-15T02:00:00.000Z",
    endsAt: "2026-10-15T05:00:00.000Z",
    venue: "ห้องสอบศูนย์การแพทย์ศิริราช",
    capacity: 20,
    candidateAdmissionIds,
  };
}

describe("admission exam workflow", () => {
  it("ให้เฉพาะเจ้าหน้าที่ราชวิทยาลัยส่วนกลางสร้าง เปิด ปิด และบันทึกผลรอบสอบ", () => {
    const candidate = admission();
    const create = (by: ScopedAcademicActor, institutionId = INSTITUTION_ID) => createAdmissionExamRound({
      institutionId,
      id: "ROUND-001",
      actor: by,
      admissions: [candidate],
      draft: draft(),
      at: "2026-09-21T02:00:00.000Z",
    });
    const denied = "จัดการรอบสอบได้เฉพาะเจ้าหน้าที่ราชวิทยาลัย";

    expect(() => create(institutionAdmin)).toThrow(denied);
    expect(() => create(collegeStaff)).toThrow(denied);
    expect(() => create({ ...actor, resourceScopes: [] })).toThrow(denied);
    expect(() => create({ ...actor, organisationId: "org-college-vpt" })).toThrow(denied);
    expect(() => create(actor, "org-royal-college")).toThrow("ไม่พบสถาบันของรอบสอบ");

    const created = create(actor);
    expect(created.institutionId).toBe(INSTITUTION_ID);
    for (const other of [institutionAdmin, collegeStaff]) {
      expect(() => openAdmissionExamRound(created, other)).toThrow(denied);
    }
    const opened = openAdmissionExamRound(created, actor, undefined, "2026-09-21T03:00:00.000Z");
    for (const other of [institutionAdmin, collegeStaff]) {
      expect(() => closeAdmissionExamRound(opened, other)).toThrow(denied);
    }
    const closed = closeAdmissionExamRound(opened, actor, undefined, "2026-10-15T06:00:00.000Z");
    expect(() => saveAdmissionExamResultDraft({
      actor: institutionAdmin, round: closed, admissionId: candidate.id, decision: "passed",
    })).toThrow(denied);
  });

  it("enforces the round transition order", () => {
    const candidate = admission();
    const created = createAdmissionExamRound({
      institutionId: INSTITUTION_ID,
      id: "ROUND-001",
      actor,
      admissions: [candidate],
      draft: draft(),
    });

    expect(() => closeAdmissionExamRound(created, actor)).toThrow(
      "ไม่สามารถเปลี่ยนรอบสอบจาก draft เป็น closed",
    );
    expect(() => saveAdmissionExamResultDraft({
      round: created,
      admissionId: candidate.id,
      decision: "passed",
      actor,
    })).toThrow("บันทึกผลได้หลังปิดรอบสอบแล้วเท่านั้น");
  });

  it("selects only approved study applicants in the exact institution", () => {
    const eligible = admission();
    const examApplicant = admission({ id: "APP-EXAM", applicationType: "exam" });
    const pending = admission({ id: "APP-PENDING", status: "pending" });
    const otherInstitution = admission({ id: "APP-OTHER", institutionId: "org-inst-chula" });

    expect(eligibleAdmissionExamCandidates(
      [eligible, examApplicant, pending, otherInstitution],
      INSTITUTION_ID,
    )).toEqual([eligible]);
  });

  it("prevents adding a candidate from another programme", () => {
    const otherProgramme = admission({ id: "APP-OTHER-PROGRAMME", program: "เภสัชกรรมชุมชน" });

    expect(() => createAdmissionExamRound({
      institutionId: INSTITUTION_ID,
      id: "ROUND-001",
      actor,
      admissions: [admission(), otherProgramme],
      draft: draft([otherProgramme.id]),
    })).toThrow("พบผู้สมัครที่ยังไม่ได้รับอนุมัติหรืออยู่นอกขอบเขตสถาบัน");
  });

  it("requires a complete draft for every candidate before publishing", () => {
    const candidates = [admission(), admission({ id: "APP-STUDY-002" })];
    const created = createAdmissionExamRound({
      institutionId: INSTITUTION_ID,
      id: "ROUND-001",
      actor,
      admissions: candidates,
      draft: draft(candidates.map((candidate) => candidate.id)),
      at: "2026-09-21T02:00:00.000Z",
    });
    const opened = openAdmissionExamRound(created, actor, undefined, "2026-09-21T03:00:00.000Z");
    const closed = closeAdmissionExamRound(opened, actor, undefined, "2026-10-15T06:00:00.000Z");
    const oneResult = saveAdmissionExamResultDraft({
      round: closed,
      admissionId: candidates[0].id,
      decision: "passed",
      score: 82,
      actor,
      at: "2026-10-15T07:00:00.000Z",
    });

    expect(() => publishAdmissionExamResults({
      round: closed,
      results: [oneResult],
      actor,
      reason: "ตรวจสอบผลแล้ว",
    })).toThrow("กรุณาบันทึกผลให้ครบทุกคนก่อนประกาศ");
  });

  it("rejects a draft result that belongs to another round", () => {
    const candidate = admission();
    const firstRound = createAdmissionExamRound({
      institutionId: INSTITUTION_ID,
      id: "ROUND-001",
      actor,
      admissions: [candidate],
      draft: draft(),
    });
    const secondRound = createAdmissionExamRound({
      institutionId: INSTITUTION_ID,
      id: "ROUND-002",
      actor,
      admissions: [candidate],
      draft: draft(),
    });
    const closedFirstRound = closeAdmissionExamRound(
      openAdmissionExamRound(firstRound, actor),
      actor,
    );
    const closedSecondRound = closeAdmissionExamRound(
      openAdmissionExamRound(secondRound, actor),
      actor,
    );
    const resultFromFirstRound = saveAdmissionExamResultDraft({
      round: closedFirstRound,
      admissionId: candidate.id,
      decision: "passed",
      actor,
    });

    expect(() => publishAdmissionExamResults({
      round: closedSecondRound,
      results: [resultFromFirstRound],
      actor,
      reason: "ตรวจสอบผลแล้ว",
    })).toThrow("พบผลสอบที่ไม่ตรงกับรอบสอบหรือรายชื่อผู้มีสิทธิ์สอบ");
  });

  it("rejects revising a published result through another round", () => {
    const candidate = admission();
    const firstRound = createAdmissionExamRound({
      institutionId: INSTITUTION_ID,
      id: "ROUND-001",
      actor,
      admissions: [candidate],
      draft: draft(),
    });
    const secondRound = createAdmissionExamRound({
      institutionId: INSTITUTION_ID,
      id: "ROUND-002",
      actor,
      admissions: [candidate],
      draft: draft(),
    });
    const closedFirstRound = closeAdmissionExamRound(
      openAdmissionExamRound(firstRound, actor),
      actor,
    );
    const result = saveAdmissionExamResultDraft({
      round: closedFirstRound,
      admissionId: candidate.id,
      decision: "passed",
      actor,
    });
    const published = publishAdmissionExamResults({
      round: closedFirstRound,
      results: [result],
      actor,
      reason: "ตรวจสอบผลแล้ว",
    });
    const publishedSecondRound = {
      ...secondRound,
      status: "published" as const,
    };

    expect(() => reviseAdmissionExamResult({
      round: publishedSecondRound,
      result: published.results[0],
      decision: "failed",
      reason: "แก้ไขผล",
      actor,
    })).toThrow("ผลสอบไม่ตรงกับรอบสอบหรือรายชื่อผู้มีสิทธิ์สอบ");
  });

  it("publishes atomically and keeps a revision trail", () => {
    const candidate = admission();
    const created = createAdmissionExamRound({
      institutionId: INSTITUTION_ID,
      id: "ROUND-001",
      actor,
      admissions: [candidate],
      draft: draft(),
      at: "2026-09-21T02:00:00.000Z",
    });
    const opened = openAdmissionExamRound(created, actor, undefined, "2026-09-21T03:00:00.000Z");
    const closed = closeAdmissionExamRound(opened, actor, undefined, "2026-10-15T06:00:00.000Z");
    const result = saveAdmissionExamResultDraft({
      round: closed,
      admissionId: candidate.id,
      decision: "passed",
      score: 82,
      actor,
      at: "2026-10-15T07:00:00.000Z",
    });
    const published = publishAdmissionExamResults({
      round: closed,
      results: [result],
      actor,
      reason: "ตรวจสอบผลครบถ้วน",
      at: "2026-10-16T02:00:00.000Z",
    });
    const revised = reviseAdmissionExamResult({
      round: published.round,
      result: published.results[0],
      decision: "withheld",
      score: 82,
      reason: "รอตรวจสอบเอกสารเพิ่มเติม",
      actor,
      at: "2026-10-16T03:00:00.000Z",
    });

    expect(published.round.status).toBe("published");
    expect(published.results[0]).toMatchObject({ status: "published", currentDecision: "passed" });
    expect(revised).toMatchObject({ status: "revised", currentDecision: "withheld" });
    expect(revised.revisions).toHaveLength(2);
    expect(revised.revisions[1]).toMatchObject({
      previousDecision: "passed",
      newDecision: "withheld",
      reason: "รอตรวจสอบเอกสารเพิ่มเติม",
    });
  });
});
