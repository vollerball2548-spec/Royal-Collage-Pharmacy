import { describe, expect, it } from "vitest";

import { LocalMasterDataRepository, MASTER_DATA_KEY } from "@/data/master-data/repository";
import { migrateMasterData, resetMasterData } from "./migrate";
import type { MasterActor, MasterData, Program, Round } from "./model";
import { MASTER_SEED_REVISION, pendingAdvancedCourses, seedMasterData } from "./seed";

const at = "2026-11-26T00:00:00.000Z";
const staff: MasterActor = { userId: "s", userName: "เจ้าหน้าที่", role: "royal_college_staff" };

/** ข้อมูลแบบที่เคยบันทึกจาก seed รุ่น 1: Short Course ต่อยอดเป็น CPE, ไม่มีป้ายข้อมูลชั่วคราว + รอบที่เจ้าหน้าที่สร้างเอง */
function legacyData(): MasterData {
  const seed = seedMasterData();
  const oldCpe = (id: string, collegeCode: string): Program => ({ id, collegeCode, kind: "cpe", titleTh: id, unitIds: ["org-inst-chula"], active: true });
  const oldRound = (programId: string): Round => ({ id: `round:${programId}:2570-1`, programId, label: "เดิม", status: "open", unitIds: ["org-inst-chula"], subjectIds: [], documents: [] });
  const staffRound: Round = { id: "round:staff-made", programId: "board:CPAT", label: "รอบที่เจ้าหน้าที่สร้าง", status: "open", unitIds: ["unit:college-office:CPAT"], subjectIds: [], documents: [] };
  const { seedRevision: _drop, ...rest } = seed;
  void _drop;
  return {
    ...rest,
    units: seed.units.map(({ provisional: _p, ...unit }) => unit),
    programs: [...seed.programs, oldCpe("short:short-pharmacy-leadership", "CPAT"), oldCpe("short:short-chronic-care", "วภท.")],
    subjects: seed.subjects.filter((subject) => !subject.id.includes(":short:")),
    rounds: [...seed.rounds, oldRound("short:short-pharmacy-leadership"), oldRound("short:short-chronic-care"), staffRound],
  };
}

describe("master data migration", () => {
  it("retires old advanced CPE programs, adds the moved subjects, flags placeholders and keeps staff edits", () => {
    const { data, changes } = migrateMasterData(legacyData(), at);
    expect(data.seedRevision).toBe(MASTER_SEED_REVISION);
    expect(data.programs.find((program) => program.id === "short:short-pharmacy-leadership")).toMatchObject({ kind: "cpe", active: false });
    // หลักสูตรระยะสั้น วภท. เป็น CPE ตามสไลด์ — คงเป็น CPE ที่เปิดใช้งาน และไม่สร้างรายวิชาหรือหลักสูตร Credit Bank ขึ้นเอง
    expect(data.programs.find((program) => program.id === "short:short-chronic-care")).toMatchObject({ kind: "cpe", active: true });
    expect(data.programs.some((program) => program.kind === "credit_bank" && program.collegeCode === "วภท.")).toBe(false);
    expect(data.subjects.some((subject) => subject.id.endsWith(":short:short-chronic-care"))).toBe(false);
    expect(data.subjects.some((subject) => subject.id === "subject:board:CPAT:short:short-pharmacy-leadership")).toBe(true);
    expect(data.rounds.find((round) => round.programId === "short:short-pharmacy-leadership" && round.label === "เดิม")?.status).toBe("closed");
    expect(data.rounds.find((round) => round.programId === "short:short-chronic-care" && round.label === "เดิม")?.status).toBe("open");
    expect(data.rounds.find((round) => round.id === "round:staff-made")?.status).toBe("open");
    expect(data.units.find((unit) => unit.id === "unit:college-office:CPAT")?.provisional).toBe(true);
    expect(changes.length).toBeGreaterThanOrEqual(3);
    expect(data.audit.at(-1)).toMatchObject({ action: "data.migrate", actorRole: "system" });
    expect(migrateMasterData(data, at).data).toBe(data);
  });

  it("rev 2 → 3 fills Excel codes only where the stored code is empty, keeping staff-entered codes", () => {
    const seed = seedMasterData();
    const rev2: MasterData = {
      ...seed,
      seedRevision: 2,
      subjects: seed.subjects.map((subject) => (subject.code === "03-1102" ? { ...subject, code: "" } : subject.code === "PHCP206" ? { ...subject, code: "STAFF-1" } : subject)),
    };
    const { data, changes } = migrateMasterData(rev2, at);
    expect(data.subjects.find((subject) => subject.id === "subject:board:สมุนไพร:นวัตกรรมเทคโนโลยีเภสัชกรรมสมุนไพร")?.code).toBe("03-1102");
    expect(data.subjects.find((subject) => subject.id.endsWith("การกำกับดูแลผลิตภัณฑ์สุขภาพเพื่อการคุ้มครองผู้บริโภค"))?.code).toBe("STAFF-1");
    expect(changes).toContainEqual(expect.stringMatching(/^เติมรหัสรายวิชาจากไฟล์ Excel 1 รายการ: 03-1102 /));
    expect(data.audit.at(-1)?.note).toContain("03-1102");
  });

  it("rev 3 → 4 records file + SHA-256 for codes the system filled, leaves staff-edited codes alone", () => {
    const seed = seedMasterData();
    const rev3: MasterData = {
      ...seed,
      seedRevision: 3,
      // รายวิชาจากไฟล์หลักสูตรระยะสั้นเพิ่มใน rev 6 จึงไม่มีในข้อมูลรุ่น 3
      subjects: seed.subjects.filter((subject) => !subject.id.includes(":file:")).map(({ codeSource: _drop, ...subject }) => (subject.code === "PHCP205" ? { ...subject, code: "STAFF-2" } : subject)),
    };
    const { data, changes } = migrateMasterData(rev3, at);
    expect(data.subjects.find((subject) => subject.code === "03-1102")?.codeSource?.files[0]).toMatchObject({ file: "21-8-69 Pharmacy_Curriculum_Courses.xlsx", sha256: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect(data.subjects.find((subject) => subject.code === "STAFF-2")?.codeSource).toBeUndefined();
    expect(changes).toContain("บันทึกแหล่งไฟล์ + SHA-256 ให้รหัสที่เติมจาก Excel 2 รายการ");
    expect(changes).toContain("เพิ่มรายวิชาย่อย Credit Bank จากไฟล์หลักสูตรระยะสั้น 55 รายการ");
    expect(data.audit.at(-1)).toMatchObject({ action: "data.migrate", target: "seed-revision-7" });
  });

  it("never touches stored applications", async () => {
    const applications = JSON.stringify({ A1: { id: "A1", subject: { code: "CIPT 401" } } });
    const values = new Map([[MASTER_DATA_KEY, JSON.stringify(legacyData())], ["pcor_applications_v1", applications]]);
    await new LocalMasterDataRepository({ getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); } }).load();
    expect(values.get("pcor_applications_v1")).toBe(applications);
  });

  it("migrates once on load through the repository and saves the result", async () => {
    const values = new Map([[MASTER_DATA_KEY, JSON.stringify(legacyData())]]);
    const repository = new LocalMasterDataRepository({ getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); } });
    const loaded = await repository.load();
    expect(loaded.seedRevision).toBe(MASTER_SEED_REVISION);
    expect((JSON.parse(values.get(MASTER_DATA_KEY)!) as MasterData).seedRevision).toBe(MASTER_SEED_REVISION);
    expect((await repository.load()).audit.filter((entry) => entry.action === "data.migrate")).toHaveLength(1);
  });

  it("resets to the seed only for master-data managers and keeps the audit trail", () => {
    const migrated = migrateMasterData(legacyData(), at).data;
    expect(() => resetMasterData(migrated, { ...staff, role: "institution_admin" }, at)).toThrow(/สิทธิ์/);
    const reset = resetMasterData(migrated, staff, at);
    expect(reset.rounds.some((round) => round.id === "round:staff-made")).toBe(false);
    expect(reset.audit.map((entry) => entry.action)).toEqual(["data.migrate", "data.reset"]);
  });

  it("treats the วภท. short course as CPE (slides) with no pending advanced course left", () => {
    expect(pendingAdvancedCourses()).toEqual([]);
    expect(seedMasterData().programs.find((program) => program.id === "short:short-chronic-care")).toMatchObject({ kind: "cpe", active: true });
  });

  it("rev 4 → 5 adds the วภท. CPE program and round, or re-activates the one rev 2 retired", () => {
    const seed = seedMasterData();
    const rev4: MasterData = { ...seed, seedRevision: 4, programs: seed.programs.filter((program) => program.id !== "short:short-chronic-care"), rounds: seed.rounds.filter((round) => round.programId !== "short:short-chronic-care") };
    const added = migrateMasterData(rev4, at);
    expect(added.data.programs.find((program) => program.id === "short:short-chronic-care")).toMatchObject({ kind: "cpe", active: true });
    expect(added.data.rounds.some((round) => round.programId === "short:short-chronic-care" && round.status === "open")).toBe(true);
    expect(added.changes).toContainEqual(expect.stringContaining("เพิ่มหลักสูตร CPE short:short-chronic-care"));

    const retired: MasterData = { ...seed, seedRevision: 4, programs: seed.programs.map((program) => (program.id === "short:short-chronic-care" ? { ...program, active: false } : program)) };
    const reopened = migrateMasterData(retired, at).data;
    expect(reopened.programs.find((program) => program.id === "short:short-chronic-care")?.active).toBe(true);
    expect(reopened.rounds.filter((round) => round.programId === "short:short-chronic-care")).toHaveLength(1);
    // หลักสูตร CPE ที่เจ้าหน้าที่ปิดเองหลัง rev 5 ไม่ถูกเปิดซ้ำ
    expect(migrateMasterData({ ...retired, seedRevision: 5 }, at).data.programs.find((program) => program.id === "short:short-chronic-care")?.active).toBe(false);
  });
});
