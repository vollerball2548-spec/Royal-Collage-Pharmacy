import { CERTIFIED_SHORT_COURSES } from "./certified-short-courses";
import { canManageMasterData, type MasterActor, type MasterAuditEntry, type MasterData, type Unit } from "./model";

const CERTIFIED_PROGRAM_IDS = new Set(CERTIFIED_SHORT_COURSES.map((course) => course.id));
import { applyImportedCodes } from "./curriculum-import";
import { ADVANCED_SHORT_COURSE_IDS, MASTER_SEED_REVISION, reviewAgainstReferenceFiles, seedMasterData, shortCourseFileSubjects } from "./seed";

/**
 * ย้ายข้อมูลหลักที่บันทึกไว้ในเบราว์เซอร์จาก seed รุ่นเก่า โดยไม่ลบสิ่งที่เจ้าหน้าที่แก้ไว้
 * rev 1 → 2:
 * - Short Course "ต่อยอด" ที่เคยเป็นหลักสูตร CPE: ปิดใช้งาน (ไม่ลบ เพราะรอบ/ใบสมัครเดิมอ้างถึง) และปิดรอบที่ยังเปิด
 * - เพิ่มรายวิชาย่อย Credit Bank ที่ย้ายมาจาก Short Course ต่อยอด (ถ้ายังไม่มี)
 * - ติดป้าย "ข้อมูลชั่วคราว" ให้หน่วย "ผู้รับผิดชอบหลักสูตร" ที่ใช้แทนสถาบัน Credit Bank
 * rev 2 → 3:
 * - เติมรหัสรายวิชาจากไฟล์ Excel ให้รายวิชาที่ยังไม่มีรหัสและ mapping ได้แน่นอน (ไม่ทับรหัสที่เจ้าหน้าที่ใส่ไว้)
 * rev 3 → 4:
 * - เทียบไฟล์หลักสูตรระยะสั้นเพิ่ม และบันทึกแหล่งไฟล์ + SHA-256 (codeSource) ให้รหัสที่ระบบเคยเติมจากไฟล์
 *   (เฉพาะรายวิชาที่รหัสยังตรงกับที่ seed เติมไว้ — ถ้าเจ้าหน้าที่แก้แล้วจะไม่แตะ)
 * rev 4 → 5:
 * - หลักสูตรระยะสั้นของวิทยาลัยเภสัชบำบัดเป็น CPE (สไลด์ขั้นตอนการฝึกอบรม): เพิ่มหลักสูตร CPE + รอบตัวอย่างจาก seed ถ้ายังไม่มี
 *   หรือเปิดใช้งานหลักสูตรที่ rev 2 เคยปิดไว้ (รอบที่ปิดแล้วคงไว้ให้เจ้าหน้าที่เปิดเอง)
 * rev 5 → 6:
 * - เพิ่มหลักสูตร CPE ที่สภาฯ ประกาศรับรอง (certified-short-courses.ts) พร้อมหน่วยงานที่รับผิดชอบและรอบตัวอย่าง (เฉพาะ id ที่ยังไม่มี)
 * - หน่วยงานที่มีอยู่แล้วได้บทบาท/วิทยาลัยเพิ่มตาม seed (รวมกับของเดิม ไม่ลบ)
 * - เพิ่มรายวิชาย่อย Credit Bank จากไฟล์หลักสูตรระยะสั้นที่ยังไม่มี (ไม่แตะรายวิชาเดิม)
 * rev 6 → 7:
 * - ใส่รหัสหลักสูตรที่ระบบตั้งให้หลักสูตรที่ยังไม่มีรหัส (ไม่ทับรหัสที่เจ้าหน้าที่ใส่)
 * ใบสมัครไม่อยู่ใน master data จึงไม่ถูกแตะ
 */
export function migrateMasterData(data: MasterData, at: string, seed: MasterData = seedMasterData()): { data: MasterData; changes: string[] } {
  if ((data.seedRevision ?? 1) >= MASTER_SEED_REVISION) return { data, changes: [] };
  const changes: string[] = [];

  const movedSubjects = seed.subjects.filter((subject) => ADVANCED_SHORT_COURSE_IDS.some((id) => subject.id.endsWith(`:${id}`)));
  const movedProgramIds = new Set(ADVANCED_SHORT_COURSE_IDS);
  const newSubjects = movedSubjects.filter((subject) => !data.subjects.some((item) => item.id === subject.id) && data.programs.some((program) => program.id === subject.programId));
  if (newSubjects.length) changes.push(`เพิ่มรายวิชาย่อย Credit Bank ${newSubjects.length} รายการ (ย้ายจาก Short Course ต่อยอด)`);

  const reopenCpe = seed.programs.filter((program) => program.kind === "cpe" && !movedProgramIds.has(program.id) && (data.seedRevision ?? 1) < 5);
  const programs = data.programs.map((program) => {
    const reopen = reopenCpe.find((item) => item.id === program.id);
    if (reopen && !program.active) {
      changes.push(`เปิดใช้งานหลักสูตร CPE ${program.id} (หลักสูตรระยะสั้นของวิทยาลัยเภสัชบำบัดเป็น CPE)`);
      return { ...program, kind: "cpe" as const, active: true };
    }
    if (program.kind !== "cpe" || !program.active || !movedProgramIds.has(program.id)) return program;
    changes.push(`ปิดใช้งานหลักสูตร CPE เดิม ${program.id} (เป็นรายวิชาต่อยอดแล้ว)`);
    return { ...program, active: false };
  }).concat(reopenCpe.filter((program) => !data.programs.some((item) => item.id === program.id)).map((program) => {
    changes.push(`เพิ่มหลักสูตร CPE ${program.id} (หลักสูตรระยะสั้นของวิทยาลัยเภสัชบำบัดเป็น CPE)`);
    return program;
  }));
  const retired = new Set(programs.filter((program, index) => program !== data.programs[index]).map((program) => program.id));
  const rounds = data.rounds.map((round) => (retired.has(round.programId) && round.status === "open" ? { ...round, status: "closed" as const } : round))
    .concat(seed.rounds.filter((round) => reopenCpe.some((program) => program.id === round.programId) && !data.programs.some((program) => program.id === round.programId) && !data.rounds.some((item) => item.id === round.id)));
  const closedRounds = rounds.slice(0, data.rounds.length).filter((round, index) => round !== data.rounds[index]).length;
  if (closedRounds) changes.push(`ปิดรอบของหลักสูตรที่ปิดใช้งาน ${closedRounds} รอบ`);

  const beforeFile = [...data.subjects, ...newSubjects];
  const fileSubjects = (data.seedRevision ?? 1) < 6 ? shortCourseFileSubjects(programs, beforeFile) : [];
  if (fileSubjects.length) changes.push(`เพิ่มรายวิชาย่อย Credit Bank จากไฟล์หลักสูตรระยะสั้น ${fileSubjects.length} รายการ`);
  const withSubjects = [...beforeFile, ...fileSubjects];
  const filled = applyImportedCodes(withSubjects, reviewAgainstReferenceFiles(withSubjects, programs));
  const filledIds = filled.filter((subject, index) => subject !== withSubjects[index]).map((subject) => `${subject.code} ${subject.titleTh}`);
  if (filledIds.length) changes.push(`เติมรหัสรายวิชาจากไฟล์ Excel ${filledIds.length} รายการ: ${filledIds.join(", ")}`);
  const seedSources = new Map(seed.subjects.flatMap((subject) => (subject.codeSource ? [[subject.id, subject] as const] : [])));
  const coded = filled.map((subject) => {
    const fromSeed = seedSources.get(subject.id);
    return !subject.codeSource && fromSeed && subject.code === fromSeed.code ? { ...subject, codeSource: fromSeed.codeSource } : subject;
  });
  const tagged = coded.filter((subject, index) => subject !== filled[index]).length;
  if (tagged) changes.push(`บันทึกแหล่งไฟล์ + SHA-256 ให้รหัสที่เติมจาก Excel ${tagged} รายการ`);

  const flaggedUnits = data.units.map((unit) => (unit.id.startsWith("unit:college-office:") && unit.provisional === undefined ? { ...unit, provisional: true } : unit));
  const flagged = flaggedUnits.filter((unit, index) => unit !== data.units[index]).length;
  if (flagged) changes.push(`ติดป้ายข้อมูลชั่วคราวให้หน่วยผู้รับผิดชอบหลักสูตร ${flagged} หน่วย`);

  // rev 6: หลักสูตร CPE ตามประกาศรับรองของสภาฯ
  const certified = (data.seedRevision ?? 1) < 6 ? seed.programs.filter((program) => CERTIFIED_PROGRAM_IDS.has(program.id) && !programs.some((item) => item.id === program.id)) : [];
  const neededUnits = new Set(certified.flatMap((program) => program.unitIds));
  const union = (a: readonly string[], b: readonly string[]) => [...new Set([...a, ...b])];
  const units = flaggedUnits.map((unit) => {
    const fromSeed = seed.units.find((item) => item.id === unit.id);
    if (!fromSeed || !neededUnits.has(unit.id)) return unit;
    const next = { ...unit, roles: union(unit.roles, fromSeed.roles) as Unit["roles"], collegeCodes: union(unit.collegeCodes, fromSeed.collegeCodes) };
    return next.roles.length === unit.roles.length && next.collegeCodes.length === unit.collegeCodes.length ? unit : next;
  }).concat(seed.units.filter((unit) => neededUnits.has(unit.id) && !data.units.some((item) => item.id === unit.id)));
  const certifiedRounds = seed.rounds.filter((round) => certified.some((program) => program.id === round.programId) && !rounds.some((item) => item.id === round.id));
  if (certified.length) changes.push(`เพิ่มหลักสูตร CPE ตามประกาศรับรองของสภาฯ ${certified.length} หลักสูตร พร้อมหน่วยงาน ${units.length - flaggedUnits.length} แห่ง`);

  // rev 7: รหัสหลักสูตรตาม seed (หลักสูตรที่เจ้าหน้าที่สร้างเองไม่มีใน seed จึงไม่ได้รหัสอัตโนมัติ)
  const seedCodes = new Map(seed.programs.map((program) => [program.id, program.code]));
  const withCodes = (list: readonly MasterData["programs"][number][]) => list.map((program) => (program.code || !seedCodes.get(program.id) ? program : { ...program, code: seedCodes.get(program.id) }));
  const uncoded = [...programs, ...certified].filter((program) => !program.code && seedCodes.get(program.id)).length;
  if (uncoded) changes.push(`ใส่รหัสหลักสูตร ${uncoded} หลักสูตร`);

  const entry: MasterAuditEntry = {
    at, actorId: "system", actorName: "ระบบ (ปรับรุ่นข้อมูล)", actorRole: "system",
    action: "data.migrate", target: `seed-revision-${MASTER_SEED_REVISION}`, note: changes.join(" · ") || "ไม่มีรายการที่ต้องเปลี่ยน",
  };
  return {
    data: { ...data, seedRevision: MASTER_SEED_REVISION, programs: withCodes([...programs, ...certified]), rounds: [...rounds, ...certifiedRounds], units, subjects: coded, audit: [...data.audit, entry] },
    changes,
  };
}

/** คืนค่าข้อมูลหลักตั้งต้น (ไม่แตะใบสมัคร) — เก็บประวัติการแก้ไขเดิมไว้ */
export function resetMasterData(current: MasterData, actor: MasterActor, at: string): MasterData {
  if (!canManageMasterData(actor.role)) throw new Error("ไม่มีสิทธิ์รีเซ็ตข้อมูลหลัก");
  const seed = seedMasterData();
  return {
    ...seed,
    audit: [...current.audit, { at, actorId: actor.userId, actorName: actor.userName, actorRole: actor.role, action: "data.reset", target: `seed-revision-${MASTER_SEED_REVISION}` }],
  };
}
