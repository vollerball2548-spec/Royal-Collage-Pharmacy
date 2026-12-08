import { describe, expect, it } from "vitest";

import { curriculumData, curriculumPrograms, shortCourseSubjectData, type CurriculumProgram } from "@/roles/shared/data/curriculum";
import { createDraftApplication } from "@/domain/applications/catalog";
import { programOfferings } from "@/roles/shared/features/admissions/program-offerings";
import { currentApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { applyImportedCodes, reviewSubjectsAgainstCurriculum, type SubjectSource } from "./curriculum-import";
import { saveSubject, type MasterActor, type Program, type Subject } from "./model";
import { pendingAdvancedCourses, reviewAgainstReferenceFiles, seedMasterData } from "./seed";

const program = (id: string, collegeCode: string, kind: Program["kind"] = "credit_bank"): Program => ({ id, collegeCode, kind, titleTh: id, unitIds: [], active: true });
const subject = (id: string, programId: string, titleTh: string, code = ""): Subject => ({ id, programId, code, titleTh, active: true });
const fourYear = (collegeCode: string, system: CurriculumProgram["system"], subjects: { code: string | null; titleTh: string }[]): CurriculumProgram => ({
  collegeCode: collegeCode as CurriculumProgram["collegeCode"], system, titleTh: null, titleEn: null, credentialTh: null, credentialEn: null, years: null, minCredits: null, trainingSystem: null, councilAnnouncement: null,
  subjects: subjects.map((item) => ({ ...item, titleEn: null, categoryLabel: null, category: "unspecified", credits: null, creditsText: null, hours: null, optionOf: null })),
});

describe("curriculum Excel review (two reference files)", () => {
  const programs = [program("cb", "CPAT"), program("cipt", "CIPT"), program("res", "วภท.", "residency"), program("vpt-cb", "วภท.")];
  const curriculum = [
    fourYear("CPAT", "credit_bank", [{ code: "CPAT201", titleTh: "ความเป็นผู้ประกอบการ" }, { code: "CPAT301", titleTh: "การเงิน (ขั้นสูง)" }]),
    fourYear("CIPT", "credit_bank", [{ code: "วภอ 401", titleTh: "ระบบคุณภาพด้านยา" }]),
    fourYear("วภท.", "residency", [{ code: "01-1", titleTh: "เภสัชบำบัด" }]),
  ];
  const short: SubjectSource = {
    source: "short.xlsx", sourceSha256: "abc",
    colleges: [
      { collegeCode: "CPAT", subjects: [{ code: "CPAT301", titleTh: "การเงิน\nขั้นสูง" }, { code: "CPAT900", titleTh: "นวัตกรรม" }, { code: "CPAT201", titleTh: "ความเป็นผู้ประกอบการ" }] },
      { collegeCode: "CIPT", subjects: [{ code: "วภอ.401", titleTh: "ระบบคุณภาพด้านยา" }] },
      { collegeCode: "วภท.", subjects: [{ code: "X-1", titleTh: "การดูแลผู้ป่วยโรคเรื้อรัง" }] },
    ],
  };
  const review = (items: Subject[]) => reviewSubjectsAgainstCurriculum(items, programs, curriculum, [short], { source: "4y.xlsx", sourceSha256: "def" });

  it("imports when college, parent program and title match exactly and both files agree on the code", () => {
    const [result] = review([subject("s1", "cb", "การเงิน ขั้นสูง")]);
    expect(result).toEqual({ subjectId: "s1", status: "imported", code: "CPAT301", sources: ["4y.xlsx", "short.xlsx"], codeSource: { files: [{ file: "4y.xlsx", sha256: "def" }, { file: "short.xlsx", sha256: "abc" }] } });
    // รายการที่มีเฉพาะในไฟล์ระยะสั้นก็ import ได้ (หลักสูตรแม่ = วุฒิบัตร Credit Bank ของวิทยาลัยเดียวกัน)
    expect(review([subject("s2", "cb", "นวัตกรรม")])[0]).toMatchObject({ status: "imported", code: "CPAT900" });
    expect(review([subject("s3", "cb", "ความเป็นผู้ประกอบการ", "CPAT 201")])[0]).toMatchObject({ status: "confirmed", sources: ["4y.xlsx", "short.xlsx"] });
  });

  it("keeps conflicting codes pending — files disagree (วภอ 401 / วภอ.401) and the system has CIPT 401", () => {
    const [result] = review([subject("c1", "cipt", "ระบบคุณภาพด้านยา", "CIPT 401")]);
    expect(result).toMatchObject({ status: "pending", reason: "ไฟล์ให้รหัสไม่ตรงกัน (วภอ 401 / วภอ.401) และรหัสในระบบคือ CIPT 401" });
    expect(result.status === "pending" && result.candidates.map((item) => item.code)).toEqual(["วภอ 401", "วภอ.401"]);
  });

  it("keeps similar names, wrong codes and taken codes pending and never overwrites a code", () => {
    expect(review([subject("p1", "cb", "ความเป็นผู้ประกอบการภายในหน่วยงาน")])[0]).toMatchObject({ status: "pending", reason: "ชื่อใกล้เคียงแต่ไม่ตรงกับไฟล์" });
    expect(review([subject("p2", "cb", "ความเป็นผู้ประกอบการ", "X-1")])[0]).toMatchObject({ status: "pending", reason: "รหัสในระบบ (X-1) ไม่ตรงกับไฟล์ (CPAT201)" });
    expect(review([subject("p3", "cb", "ไม่มีในไฟล์")])[0]).toMatchObject({ status: "pending", reason: "ไม่พบรายวิชานี้ในไฟล์ Excel", candidates: [] });
    const items = [subject("a", "cb", "การเงิน ขั้นสูง"), subject("b", "cb", "อื่น", "CPAT301")];
    expect(review(items)[0]).toMatchObject({ status: "pending", reason: expect.stringContaining("ถูกใช้") });
    expect(applyImportedCodes([subject("k", "cb", "การเงิน ขั้นสูง", "MINE")], review([subject("k", "cb", "การเงิน ขั้นสูง")]))[0].code).toBe("MINE");
  });

  it("never treats วภท. as Credit Bank, even if a Credit Bank program for it existed", () => {
    expect(review([subject("v1", "res", "เภสัชบำบัด")])[0]).toMatchObject({ status: "pending", reason: "ไม่ได้ผูกกับหลักสูตร Credit Bank" });
    expect(review([subject("v2", "vpt-cb", "การดูแลผู้ป่วยโรคเรื้อรัง")])[0]).toMatchObject({ status: "pending", reason: expect.stringContaining("Residency ไม่ใช่ Credit Bank") });
  });
});

describe("seed against the real reference files", () => {
  const data = seedMasterData();
  const reviews = reviewAgainstReferenceFiles(data.subjects, data.programs);
  const byId = (id: string) => reviews.find((item) => item.subjectId === id);

  it("records both source files with SHA-256", () => {
    expect(curriculumData.source).toBe("21-8-69 Pharmacy_Curriculum_Courses.xlsx");
    expect(curriculumData.sourceSha256).toBe("0d0493e58b92b9137f2c32901c76c3edf0a72cb3d89d9e82a96dfd53a532e0af");
    expect(shortCourseSubjectData.source).toBe("หลักสูตรระยะสั้น (ในหลักสูตรวุฒิบัตร).xlsx");
    expect(shortCourseSubjectData.sourceSha256).toBe("7f6dd145668f16e1e9b7b41a925a2767e7406f0ad98f01302cb7fcadb0030956");
  });

  it("matches the confirmed training systems: Residency = วภท., CPPM · Credit Bank = the other five", () => {
    const system = Object.fromEntries(curriculumPrograms.map((item) => [item.collegeCode, item.system]));
    expect(system).toEqual({ "วภท.": "residency", CPPM: "residency", "วภช.": "credit_bank", CPAT: "credit_bank", CIPT: "credit_bank", สมุนไพร: "credit_bank", "วคบท.": "credit_bank" });
    expect(data.programs.some((item) => item.kind === "credit_bank" && (item.collegeCode === "วภท." || item.collegeCode === "CPPM"))).toBe(false);
  });

  it("gives 7 confirmed, 3 imported (with file + SHA-256) and 32 pending out of the 42 form subjects", () => {
    const form = reviews.filter((review) => !review.subjectId.includes(":file:"));
    const of = (list: typeof reviews, status: string) => list.filter((review) => review.status === status).length;
    expect([form.length, of(form, "confirmed"), of(form, "imported"), of(form, "pending")]).toEqual([42, 7, 3, 32]);
    // รายวิชาจากไฟล์หลักสูตรระยะสั้น: pending เฉพาะที่ไฟล์ทั้งสองให้รหัสต่างกัน (CIPT วภอ 101 / วภอ.101 ฯลฯ และ CPAT102)
    const file = reviews.filter((review) => review.subjectId.includes(":file:"));
    expect([file.length, of(file, "imported"), of(file, "pending")]).toEqual([55, 42, 13]);
    const herbal = data.subjects.find((item) => item.id === "subject:board:สมุนไพร:นวัตกรรมเทคโนโลยีเภสัชกรรมสมุนไพร")!;
    expect(herbal.code).toBe("03-1102");
    expect(herbal.codeSource?.files.map((file) => file.file)).toEqual([curriculumData.source, shortCourseSubjectData.source]);
    expect(byId("subject:board:CPAT:CPAT201")).toMatchObject({ status: "confirmed", sources: [curriculumData.source, shortCourseSubjectData.source] });
  });

  it("keeps CIPT 401/402 pending with candidates from both files and does not guess CPAT / วคบท. codes", () => {
    for (const code of ["401", "402"]) {
      const result = byId(`subject:board:CIPT:CIPT ${code}`);
      expect(result).toMatchObject({ status: "pending", reason: `ไฟล์ให้รหัสไม่ตรงกัน (วภอ ${code} / วภอ.${code}) และรหัสในระบบคือ CIPT ${code}` });
      expect(data.subjects.find((item) => item.id === `subject:board:CIPT:CIPT ${code}`)?.code).toBe(`CIPT ${code}`);
    }
    expect(data.subjects.find((item) => item.id === "subject:board:CPAT:short:short-pharmacy-leadership")?.code).toBe("");
    expect(data.subjects.find((item) => item.id === "subject:board:วคบท.:short:short-regulatory-writing")?.code).toBe("");
    expect(byId("subject:board:วภช.:CCPT101")).toMatchObject({ status: "pending", reason: "รหัสตรงกับไฟล์ แต่ชื่อรายวิชาไม่ตรง" });
  });

  it("keeps the วภท. short course out of Credit Bank: it is CPE per the training slides", () => {
    expect(pendingAdvancedCourses()).toEqual([]);
    expect(data.subjects.some((item) => item.id.endsWith("short:short-chronic-care"))).toBe(false);
    expect(data.programs.find((item) => item.id === "short:short-chronic-care")?.kind).toBe("cpe");
  });

  it("drops the Excel provenance when staff change an imported code", () => {
    const staff: MasterActor = { userId: "s", userName: "เจ้าหน้าที่", role: "royal_college_staff" };
    const herbal = data.subjects.find((item) => item.code === "03-1102")!;
    expect(saveSubject(data, { ...herbal, titleTh: herbal.titleTh }, staff, "2026-11-27T00:00:00.000Z").subjects.find((item) => item.id === herbal.id)?.codeSource).toBeDefined();
    expect(saveSubject(data, { ...herbal, code: "03-9999" }, staff, "2026-11-27T00:00:00.000Z").subjects.find((item) => item.id === herbal.id)?.codeSource).toBeUndefined();
  });

  it("old applications keep the subject code they were saved with when master data changes later", () => {
    const offering = programOfferings.find((item) => item.id === "board:CIPT")!;
    const master = { id: "subject:board:CIPT:CIPT 401", code: "CIPT 401", titleTh: "ระบบคุณภาพด้านยา" };
    const application = createDraftApplication({ id: "A1", kind: "study", offering, profile: currentApplicantProfile(), actor: { userId: "m", userName: "ผู้สมัคร", role: "student", organisationId: "org" }, at: "2026-11-27T00:00:00.000Z", subject: master });
    master.code = "วภอ 401";
    expect(application.subject?.code).toBe("CIPT 401");
  });
});
