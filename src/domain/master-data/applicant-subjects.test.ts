import { describe, expect, it } from "vitest";

import { applicantCatalog, saveSubject, setSubjectOpenToApplicants, type MasterActor } from "./model";
import { seedMasterData, subjectsOpenToApplicants } from "./seed";

const at = "2026-11-27T00:00:00.000Z";
const staff: MasterActor = { userId: "s", userName: "เจ้าหน้าที่", role: "royal_college_staff" };
const admin: MasterActor = { userId: "a", userName: "แอดมิน", role: "super_admin" };

describe("pending-review subjects on the applicant side", () => {
  const data = seedMasterData();
  const catalog = (source = data) => applicantCatalog(source, at, true, subjectsOpenToApplicants(source));
  const subjectIds = (source = data, programId = "board:CIPT") => {
    const c = catalog(source);
    return c.rounds.filter((round) => round.programId === programId).flatMap((round) => c.subjects(round).map((subject) => subject.id));
  };

  it("hides pending subjects and drops Credit Bank programs left with nothing to choose", () => {
    expect(subjectIds(data, "board:CPAT")).toContain("subject:board:CPAT:CPAT201"); // Confirmed
    expect(subjectIds(data, "board:CPAT")).not.toContain("subject:board:CPAT:CPAT003"); // Pending
    // CIPT 401/402/404/501 (แบบฟอร์มเดิม) ยัง pending · CIPT ขึ้นในหน้าสมัครจากรายวิชาของไฟล์หลักสูตรระยะสั้นที่รหัสตรงกันทุกไฟล์
    expect(subjectIds()).not.toContain("subject:board:CIPT:CIPT 401");
    expect(subjectIds().length).toBeGreaterThan(0);
    // วิทยาลัยที่ไม่มีหลักสูตร Credit Bank ไม่ขึ้น
    expect(catalog().programs.some((program) => program.kind === "credit_bank" && program.collegeCode === "CPPM")).toBe(false);
  });

  it("lets royal staff open a pending subject with its current code, audited, and re-hides it if the code changes", () => {
    expect(() => setSubjectOpenToApplicants(data, "subject:board:CIPT:CIPT 401", true, admin, at)).toThrow(/เจ้าหน้าที่ราชวิทยาลัย/);
    const opened = setSubjectOpenToApplicants(data, "subject:board:CIPT:CIPT 401", true, staff, at);
    expect(opened.audit.at(-1)).toMatchObject({ action: "subject.open_to_applicants", actorId: "s", target: "subject:board:CIPT:CIPT 401" });
    expect(subjectIds(opened)).toContain("subject:board:CIPT:CIPT 401");

    const subject = opened.subjects.find((item) => item.id === "subject:board:CIPT:CIPT 401")!;
    const recoded = saveSubject(opened, { ...subject, code: "วภอ 401" }, staff, at);
    expect(recoded.subjects.find((item) => item.id === subject.id)?.openToApplicants).toBeUndefined();
    expect(subjectIds(recoded)).not.toContain(subject.id);

    const closed = setSubjectOpenToApplicants(opened, subject.id, false, staff, at);
    expect(closed.audit.at(-1)?.action).toBe("subject.close_to_applicants");
    expect(subjectIds(closed)).not.toContain(subject.id);
  });
});
