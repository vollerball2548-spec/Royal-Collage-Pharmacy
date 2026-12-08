import { describe, expect, it, vi } from "vitest";

import { ORGANISATIONS, type OrganisationScope, type SystemRole } from "@/roles/shared/features/roles/access-model";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";
import { DEFAULT_ROLE_ASSIGNMENTS } from "@/roles/shared/features/roles/role-assignment";

import { GRADE_CODES, getGradeReportTermRange, type CreateGradeReportInput } from "./model";
import { createGradeReportRepository, GRADE_REPORT_STORAGE_KEY, listPublicGradeAnnouncements } from "./repository";

const now = new Date("2026-12-08T00:00:00.000Z");
const input: CreateGradeReportInput = {
  title: " ผลการฝึกอบรม ",
  academicYear: 2569,
  term: 2,
  rows: GRADE_CODES.map((grade) => ({ studentId: `ID-${grade}`, studentName: `ชื่อ ${grade}`, grade })),
};

function session(role: SystemRole, organisation: OrganisationScope, scope: string, userId: string = role): PortalSession {
  return { role, organisation, resourceScopes: [scope], userId, signedInAt: now.toISOString(), displayName: userId };
}

function institution(organisation: OrganisationScope) {
  return session("institution_admin", organisation, `institution:${organisation.id}`);
}

const collegeStaff = institution(ORGANISATIONS.therapeuticCollege);
const president = session("president", ORGANISATIONS.therapeuticCollege, "signature:college", "president-vpt-current");
const centralStaff = session("royal_college_staff", ORGANISATIONS.royalCollege, "staff:central");

function fixture() {
  const values = new Map<string, string>();
  const store = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
  };
  let actor: PortalSession | null = institution(ORGANISATIONS.siriraj);
  let clock = now;
  let id = 0;
  const notify = vi.fn();
  const repository = createGradeReportRepository({
    store,
    getAuthority: () => ({ session: actor, now: clock, assignments: DEFAULT_ROLE_ASSIGNMENTS }),
    makeId: () => `grade-report-${++id}`,
    notify,
  });
  return {
    store,
    repository,
    notify,
    actAs(next: PortalSession | null) { actor = next; },
    setClock(next: Date) { clock = next; },
  };
}

describe("grade reports", () => {
  it("derives institution and college from the logged-in account and normalizes the submitted snapshot", async () => {
    const { repository, store } = fixture();
    const forged = {
      ...input,
      collegeId: ORGANISATIONS.precisionMedicineCollege.id,
      institutionId: ORGANISATIONS.ramathibodi.id,
      status: "published",
    };
    const report = await repository.createReport(forged);
    expect(report).toMatchObject({
      title: "ผลการฝึกอบรม",
      collegeId: ORGANISATIONS.therapeuticCollege.id,
      institutionId: ORGANISATIONS.siriraj.id,
      status: "submitted",
      submitted: { userId: "institution_admin", at: now.toISOString() },
    });
    expect(repository.listReports()).toEqual([report]);
    expect(listPublicGradeAnnouncements(store)).toEqual([]);
  });

  it("isolates reports by institution and college and rejects unscoped roles", async () => {
    const { repository, actAs } = fixture();
    const ownReport = await repository.createReport(input);
    actAs(institution(ORGANISATIONS.chula));
    const otherInstitution = await repository.createReport(input);
    expect(repository.listReports()).toEqual([otherInstitution]);
    actAs(institution(ORGANISATIONS.ramathibodi));
    await repository.createReport(input);
    actAs(collegeStaff);
    expect(repository.listReports()).toEqual([otherInstitution, ownReport]);
    await expect(repository.createReport(input)).rejects.toMatchObject({ code: "forbidden" });
    actAs(institution(ORGANISATIONS.precisionMedicineCollege));
    await expect(repository.transitionReport(ownReport.id, "certifyByPresident")).rejects.toMatchObject({ code: "not_found" });

    for (const actor of [
      null,
      session("super_admin", ORGANISATIONS.system, "*"),
      session("student", ORGANISATIONS.siriraj, "student:self"),
      session("royal_college_staff", ORGANISATIONS.royalCollege, "staff:finance"),
      session("institution_admin", ORGANISATIONS.siriraj, `institution:${ORGANISATIONS.chula.id}`),
    ]) {
      actAs(actor);
      expect(repository.listReports()).toEqual([]);
      await expect(repository.createReport(input)).rejects.toMatchObject({ code: "forbidden" });
    }
  });

  it("validates all grades, required fields, duplicate learner IDs, and semester boundaries", async () => {
    const { repository, store } = fixture();
    expect(getGradeReportTermRange(2569, 1)).toEqual({ startMonth: 6, startYear: 2569, endMonth: 11, endYear: 2569 });
    expect(getGradeReportTermRange(2569, 2)).toEqual({ startMonth: 12, startYear: 2569, endMonth: 5, endYear: 2570 });
    for (const invalid of [
      { ...input, title: " " },
      { ...input, academicYear: 2569.5 },
      { ...input, term: 3 },
      { ...input, rows: [] },
      { ...input, rows: [{ studentId: "1", studentName: "Name", grade: "A" }] },
      { ...input, rows: [{ studentId: "1", studentName: " ", grade: "F" }] },
      { ...input, rows: [input.rows[0], { ...input.rows[1], studentId: " id-s " }] },
    ]) {
      await expect(repository.createReport(invalid as CreateGradeReportInput)).rejects.toMatchObject({ code: "invalid_input" });
    }
    expect(store.setItem).not.toHaveBeenCalled();
    expect((await repository.createReport(input)).rows.map(({ grade }) => grade)).toEqual(GRADE_CODES);
  });

  it("requires an active assigned president and ordered actions, then publishes only pass names", async () => {
    const { repository, store, actAs, setClock } = fixture();
    const report = await repository.createReport(input);

    actAs(centralStaff);
    expect(repository.listReports()).toEqual([]);
    await expect(repository.transitionReport(report.id, "publishReport")).rejects.toMatchObject({ code: "not_found" });
    actAs(collegeStaff);
    await expect(repository.transitionReport(report.id, "certifyByPresident")).rejects.toMatchObject({ code: "forbidden" });

    actAs({ ...president, userId: "wrong-president" });
    await expect(repository.transitionReport(report.id, "certifyByPresident")).rejects.toMatchObject({ code: "not_found" });
    actAs(president);
    setClock(new Date("2027-08-01T00:00:00.000Z"));
    expect(repository.listReports()).toEqual([]);
    await expect(repository.transitionReport(report.id, "certifyByPresident")).rejects.toMatchObject({ code: "not_found" });
    setClock(now);
    const presidentApproved = await repository.transitionReport(report.id, "certifyByPresident");
    expect(presidentApproved).toMatchObject({ status: "president_certified", presidentCertification: { userId: president.userId } });
    expect(listPublicGradeAnnouncements(store)).toEqual([]);

    actAs(centralStaff);
    const published = await repository.transitionReport(report.id, "publishReport");
    expect(published).toMatchObject({ status: "published", publication: { userId: centralStaff.userId } });
    expect(listPublicGradeAnnouncements(store)).toEqual([{
      id: report.id,
      title: report.title,
      academicYear: report.academicYear,
      term: report.term,
      institutionName: report.institutionName,
      collegeName: report.collegeName,
      publishedAt: now.toISOString(),
      passList: [{ studentName: "ชื่อ S" }],
    }]);

    const snapshot = store.getItem(GRADE_REPORT_STORAGE_KEY);
    await expect(repository.transitionReport(report.id, "publishReport")).rejects.toMatchObject({ code: "invalid_transition" });
    actAs(president);
    await expect(repository.transitionReport(report.id, "certifyByPresident")).rejects.toMatchObject({ code: "invalid_transition" });
    expect(store.getItem(GRADE_REPORT_STORAGE_KEY)).toBe(snapshot);
  });

  it("re-reads persisted state and preserves it when a commit fails or a command is retried", async () => {
    const { repository, store, actAs, notify } = fixture();
    const [first, second] = await Promise.all([repository.createReport(input), repository.createReport(input)]);
    expect(repository.listReports()).toEqual([second, first]);
    actAs(president);
    store.setItem.mockImplementationOnce(() => { throw new Error("QuotaExceededError"); });
    await expect(repository.transitionReport(first.id, "certifyByPresident")).rejects.toMatchObject({ code: "storage" });
    expect(repository.listReports()).toEqual([second, first]);
    expect(notify).toHaveBeenCalledTimes(2);

    const outcomes = await Promise.allSettled([
      repository.transitionReport(first.id, "certifyByPresident"),
      repository.transitionReport(first.id, "certifyByPresident"),
    ]);
    expect(outcomes.map(({ status }) => status)).toEqual(["fulfilled", "rejected"]);
    expect(repository.listReports().map(({ status }) => status)).toEqual(["submitted", "president_certified"]);
  });

  it("fails closed if stored data cannot be validated", async () => {
    const { repository, store } = fixture();
    const report = await repository.createReport(input);
    const invalid = JSON.stringify([{ ...report, status: "published", publication: report.submitted }]);
    store.setItem(GRADE_REPORT_STORAGE_KEY, invalid);
    expect(() => listPublicGradeAnnouncements(store)).toThrow("อ่านข้อมูลรายงานผลการเรียนไม่สำเร็จ");
    await expect(repository.createReport(input)).rejects.toMatchObject({ code: "storage" });
    expect(store.getItem(GRADE_REPORT_STORAGE_KEY)).toBe(invalid);
  });
});
