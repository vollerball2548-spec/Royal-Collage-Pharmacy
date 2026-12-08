import { describe, expect, it } from "vitest";

import { CERTIFIED_SHORT_COURSES } from "./certified-short-courses";
import { migrateMasterData } from "./migrate";
import { applicantCatalog, validateProgram, validateRound, type MasterData } from "./model";
import { seedMasterData } from "./seed";

const at = "2026-12-01T00:00:00.000Z";

describe("CPE courses certified by the Pharmacy Council", () => {
  const data = seedMasterData();

  it("seeds every certified course as a valid, applicant-visible CPE program with a round", () => {
    expect(new Set(CERTIFIED_SHORT_COURSES.map((course) => course.id)).size).toBe(CERTIFIED_SHORT_COURSES.length);
    const catalog = applicantCatalog(data, at);
    for (const course of CERTIFIED_SHORT_COURSES) {
      const program = data.programs.find((item) => item.id === course.id)!;
      expect(program.kind).toBe("cpe");
      expect(validateProgram(data, program)).toEqual([]);
      const round = data.rounds.find((item) => item.programId === course.id)!;
      expect(validateRound(data, round)).toEqual([]);
      expect(round.fee).toBeUndefined();
      expect(catalog.programs.some((item) => item.id === course.id)).toBe(true);
    }
  });

  it("gives every seeded program a unique system code, certified short courses numbered first", () => {
    const codes = data.programs.map((program) => program.code);
    expect(codes.every(Boolean)).toBe(true);
    expect(new Set(codes).size).toBe(codes.length);
    expect(data.programs.find((program) => program.id === "cpe:cpht:oncology")?.code).toBe("CPhT-SC-01");
    expect(data.programs.find((program) => program.id === "board:CPAT")?.code).toBe("CPAT-CB");
    expect(data.programs.find((program) => program.id === "board:วภท.")?.code).toBe("CPhT-RES");
    const staffCoded = migrateMasterData({ ...data, seedRevision: 6, programs: data.programs.map((program) => (program.id === "board:CPAT" ? { ...program, code: "STAFF-1" } : { ...program, code: undefined })) }, at).data;
    expect(staffCoded.programs.find((program) => program.id === "board:CPAT")?.code).toBe("STAFF-1");
    expect(staffCoded.programs.find((program) => program.id === "board:วภท.")?.code).toBe("CPhT-RES");
  });

  it("covers the colleges and announcements read from the files", () => {
    const byCollege = (code: string) => CERTIFIED_SHORT_COURSES.filter((course) => course.collegeCode === code).length;
    expect([byCollege("วภท."), byCollege("วคบท."), byCollege("สมุนไพร")]).toEqual([16, 3, 1]);
    const announcements = new Set(CERTIFIED_SHORT_COURSES.flatMap((course) => course.certifications.map((item) => item.announcement)));
    expect([...announcements].sort()).toEqual(["107/2563", "13/2563", "38/2556", "51/2559", "60/2561", "61/2561", "61/2562", "66/2563", "69/2563", "8/2562"].sort());
  });

  it("rev 5 → 6 adds the certified programs, units and rounds without touching staff edits", () => {
    const seed = seedMasterData();
    const ids = new Set(CERTIFIED_SHORT_COURSES.map((course) => course.id));
    const nu = seed.units.find((unit) => unit.id === "org-inst-nu-pharmacy")!;
    const rev5: MasterData = {
      ...seed,
      seedRevision: 5,
      programs: seed.programs.filter((program) => !ids.has(program.id)),
      rounds: seed.rounds.filter((round) => !ids.has(round.programId)),
      units: seed.units.filter((unit) => !unit.id.startsWith("unit:ext:")).map((unit) => (unit.id === nu.id ? { ...unit, roles: ["training"], collegeCodes: ["วภท.", "STAFF"] } : unit)),
    };
    const { data: migrated, changes } = migrateMasterData(rev5, at);
    expect(migrated.programs.filter((program) => ids.has(program.id))).toHaveLength(ids.size);
    expect(migrated.rounds.filter((round) => ids.has(round.programId))).toHaveLength(ids.size);
    expect(migrated.units.find((unit) => unit.id === nu.id)).toMatchObject({ roles: ["training", "responsible"], collegeCodes: ["วภท.", "STAFF", "สมุนไพร"] });
    expect(migrated.units.some((unit) => unit.id === "unit:ext:hospital-pharmacy-association")).toBe(true);
    expect(changes).toContainEqual(expect.stringContaining(`เพิ่มหลักสูตร CPE ตามประกาศรับรองของสภาฯ ${ids.size} หลักสูตร`));
    for (const program of migrated.programs.filter((item) => ids.has(item.id))) expect(validateProgram(migrated, program)).toEqual([]);
  });
});
