import { describe, expect, it } from "vitest";

import { LocalMasterDataRepository } from "@/data/master-data/repository";
import { applicantCatalog, canManageMasterData, canManageRounds, saveRound, saveSubject, setRoundStatus, unitLabel, type MasterActor, type Round } from "./model";
import { seedMasterData } from "./seed";

const staff: MasterActor = { userId: "s", userName: "เจ้าหน้าที่", role: "royal_college_staff" };
const admin: MasterActor = { userId: "a", userName: "แอดมิน", role: "super_admin" };
const college: MasterActor = { userId: "c", userName: "วิทยาลัย", role: "institution_admin" };
const at = "2026-11-26T00:00:00.000Z";

describe("master data permissions", () => {
  it("lets super admin and royal staff edit master data, but only royal staff open or close rounds", () => {
    expect(canManageMasterData("super_admin")).toBe(true);
    expect(canManageMasterData("royal_college_staff")).toBe(true);
    expect(canManageMasterData("institution_admin")).toBe(false);
    expect(canManageRounds("royal_college_staff")).toBe(true);
    expect(canManageRounds("super_admin")).toBe(false);
    const data = seedMasterData();
    const round = data.rounds[0];
    expect(() => setRoundStatus(data, round.id, "closed", admin, at)).toThrow(/สิทธิ์/);
    expect(() => setRoundStatus(data, round.id, "closed", college, at)).toThrow(/สิทธิ์/);
    const closed = setRoundStatus(data, round.id, "closed", staff, at, "ครบกำหนด");
    expect(closed.rounds[0].status).toBe("closed");
    expect(closed.audit.at(-1)).toMatchObject({ action: "round.close", target: round.id, note: "ครบกำหนด" });
  });
});

describe("ประกาศรับสมัครโดยวิทยาลัย / สถาบัน", () => {
  const data = seedMasterData();
  const vpt: MasterActor = { ...college, organisationId: "org-college-vpt" };
  const roundOf = (programId: string) => data.rounds.find((round) => round.programId === programId)!;

  it("lets a college open rounds of its own programs only", () => {
    expect(setRoundStatus(data, roundOf("board:วภท.").id, "closed", vpt, at).rounds.find((round) => round.programId === "board:วภท.")?.status).toBe("closed");
    expect(() => setRoundStatus(data, roundOf("board:CPPM").id, "closed", vpt, at)).toThrow(/สิทธิ์/);
  });

  it("lets an institution open short-course rounds for itself only", () => {
    const program = data.programs.find((item) => item.kind === "cpe" && item.unitIds.some((id) => id.startsWith("org-inst-")))!;
    const own = program.unitIds.find((id) => id.startsWith("org-inst-"))!;
    const actor: MasterActor = { ...college, organisationId: own };
    const round: Round = { id: "r-own", programId: program.id, label: "รอบสถาบัน", status: "draft", unitIds: [own], subjectIds: [], documents: [] };
    expect(saveRound(data, round, actor, at).rounds.at(-1)?.id).toBe("r-own");
    // ย้ายรอบที่มีสถาบันอื่นร่วมอยู่มาเป็นของตนไม่ได้
    const shared = { ...data, rounds: [...data.rounds, { ...round, unitIds: [own, "org-other"] }] };
    expect(() => saveRound(shared, round, actor, at)).toThrow(/สิทธิ์/);
    expect(() => setRoundStatus(data, roundOf("board:วภท.").id, "closed", actor, at)).toThrow(/สิทธิ์/);
  });
});

describe("master data seed", () => {
  const data = seedMasterData();

  it("includes the pharmacogenomics college and keeps existing program ids", () => {
    expect(data.colleges.map((item) => item.code)).toContain("CPPM");
    expect(data.programs.some((program) => program.id === "board:วภท." && program.kind === "residency")).toBe(true);
    expect(data.programs.find((program) => program.id === "board:CPPM")?.unitIds).toEqual(["org-inst-ramathibodi"]);
  });

  it("moves advanced (ต่อยอด) short courses out of CPE into Credit Bank subjects", () => {
    expect(data.programs.some((program) => program.id === "short:short-pharmacy-leadership")).toBe(false);
    expect(data.programs.find((program) => program.id === "short:short-chronic-care")?.kind).toBe("cpe");
    expect(data.subjects.find((subject) => subject.id === "subject:board:CPAT:short:short-pharmacy-leadership")).toMatchObject({ programId: "board:CPAT", code: "", credits: 3 });
    expect(data.programs.filter((program) => program.kind === "cpe").length).toBeGreaterThan(0);
  });

  it("flags the Credit Bank college-office fallback as provisional", () => {
    const office = data.units.find((unit) => unit.id === "unit:college-office:CPAT")!;
    expect(office.provisional).toBe(true);
    expect(unitLabel(office)).toContain("ข้อมูลชั่วคราว");
    expect(data.units.filter((unit) => !unit.id.startsWith("unit:college-office:")).every((unit) => !unit.provisional)).toBe(true);
  });

  it("ties every Credit Bank subject to a 4-year Credit Bank program", () => {
    expect(data.subjects.length).toBeGreaterThan(0);
    for (const subject of data.subjects) {
      expect(data.programs.find((program) => program.id === subject.programId)?.kind).toBe("credit_bank");
    }
    const cpe = data.programs.find((program) => program.kind === "cpe")!;
    expect(() => saveSubject(data, { id: "x", programId: cpe.id, code: "X1", titleTh: "ทดสอบ", active: true }, staff, at)).toThrow(/Credit Bank/);
  });
});

describe("round validation", () => {
  const data = seedMasterData();
  const cpe = data.programs.find((program) => program.kind === "cpe" && program.unitIds.length > 0)!;
  const draft: Round = { id: "r-new", programId: cpe.id, label: "รอบใหม่", status: "open", unitIds: [], subjectIds: [], documents: [] };

  it("requires the responsible unit for CPE and starts new rounds as draft", () => {
    expect(() => saveRound(data, draft, staff, at)).toThrow(/หน่วยงานที่รับผิดชอบ/);
    const saved = saveRound(data, { ...draft, unitIds: [cpe.unitIds[0]] }, staff, at);
    expect(saved.rounds.at(-1)?.status).toBe("draft");
    expect(() => saveRound(data, { ...draft, unitIds: ["org-inst-ramathibodi-x"] }, staff, at)).toThrow();
  });

  it("rejects subjects on non Credit Bank rounds and bad dates", () => {
    expect(() => saveRound(data, { ...draft, unitIds: [cpe.unitIds[0]], subjectIds: [data.subjects[0].id] }, staff, at)).toThrow(/Credit Bank/);
    expect(() => saveRound(data, { ...draft, unitIds: [cpe.unitIds[0]], opensAt: "2027-02-01", closesAt: "2027-01-01" }, staff, at)).toThrow(/วันเปิดรับ/);
  });
});

describe("applicant catalog", () => {
  it("shows only active colleges, units and open rounds", () => {
    const data = seedMasterData();
    const residency = data.rounds.find((round) => round.programId === "board:วภท.")!;
    expect(applicantCatalog(data, at).rounds.some((round) => round.id === residency.id)).toBe(true);

    const closed = setRoundStatus(data, residency.id, "closed", staff, at);
    expect(applicantCatalog(closed, at).programs.some((program) => program.id === "board:วภท.")).toBe(false);

    const inactiveUnit = { ...data, units: data.units.map((unit) => (unit.id === "org-inst-psu-pharmacy" ? { ...unit, active: false } : unit)) };
    expect(applicantCatalog(inactiveUnit, at).rounds.find((round) => round.id === residency.id)?.unitIds).not.toContain("org-inst-psu-pharmacy");

    const inactiveCollege = { ...data, colleges: data.colleges.map((item) => (item.code === "วภท." ? { ...item, active: false } : item)) };
    expect(applicantCatalog(inactiveCollege, at).colleges.map((item) => item.code)).not.toContain("วภท.");

    const outOfWindow = { ...data, rounds: data.rounds.map((round) => (round.id === residency.id ? { ...round, closesAt: "2026-01-31" } : round)) };
    expect(applicantCatalog(outOfWindow, at).rounds.some((round) => round.id === residency.id)).toBe(false);
    expect(applicantCatalog(data, at, false).rounds).toEqual([]);
  });
});

describe("master data repository", () => {
  it("falls back to the seed and round-trips saved data", async () => {
    const values = new Map<string, string>();
    const repo = new LocalMasterDataRepository({ getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); } });
    const data = await repo.load();
    await repo.save(setRoundStatus(data, data.rounds[0].id, "closed", staff, at));
    expect((await repo.load()).rounds[0].status).toBe("closed");
    values.set("pcor_master_data_v1", "{bad json");
    expect((await repo.load()).rounds[0].status).toBe("open");
  });
});
