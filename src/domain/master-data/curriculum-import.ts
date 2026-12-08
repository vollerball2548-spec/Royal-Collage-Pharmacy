import type { CurriculumProgram } from "@/roles/shared/data/curriculum";
import type { Program, Subject, SubjectCodeSource } from "./model";

/**
 * ตรวจรายวิชาย่อย Credit Bank ใน master data เทียบกับไฟล์ Excel ของราชวิทยาลัย
 * - ไฟล์หลักสูตร 4 ปี → curriculum.json (ระบุว่าวิทยาลัยใดเป็น Residency / Credit Bank)
 * - ไฟล์หลักสูตรระยะสั้นในหลักสูตรวุฒิบัตร → short-course-subjects.json
 * (ทั้งคู่สร้างด้วย scripts/import-curriculum.py — ดู docs/round-system.md)
 *
 * ใช้รหัสจากไฟล์เฉพาะกรณีแน่นอน: วิทยาลัยเดียวกัน + หลักสูตรแม่เป็น Credit Bank ตามไฟล์ 4 ปี
 * + ชื่อรายวิชาตรงกัน (ต่างกันได้แค่ช่องว่าง/วรรคตอน/การขึ้นบรรทัด) + ทุกไฟล์ที่ชื่อตรงให้รหัสเดียวกันทุกตัวอักษร
 * นอกนั้นเป็น pending review พร้อม candidate จากไฟล์ — ไม่เดา ไม่ทับรหัสที่มีอยู่แล้ว
 */
export interface SubjectCandidate {
  code: string | null;
  titleTh: string | null;
  /** ไฟล์ต้นทางของ candidate */
  source: string;
}

export type SubjectReview =
  | { subjectId: string; status: "confirmed"; code: string; sources: string[] }
  | { subjectId: string; status: "imported"; code: string; sources: string[]; codeSource: SubjectCodeSource }
  | { subjectId: string; status: "pending"; reason: string; candidates: SubjectCandidate[] };

/** แหล่งรายวิชาเพิ่มเติม (เช่น ไฟล์หลักสูตรระยะสั้น) — หลักสูตรแม่ = หลักสูตรวุฒิบัตรของวิทยาลัยนั้น */
export interface SubjectSource {
  source: string;
  sourceSha256?: string;
  colleges: readonly { collegeCode: string; subjects: readonly { code: string; titleTh: string }[] }[];
}

export const normalizeTitle = (text: string | null | undefined) => (text ?? "").replace(/[\s()（）.,:;"'“”‘’\-–—]/g, "").toLowerCase();
const normalizeCode = (code: string | null | undefined) => (code ?? "").replace(/\s+/g, "").toUpperCase();
/** ใช้ตอนเทียบรหัสระหว่างไฟล์: ต่างกันแม้แค่จุด (วภอ 401 / วภอ.401) ถือว่าไม่ตรง ต้องให้ราชวิทยาลัยยืนยัน */
const exactCode = (code: string | null | undefined) => (code ?? "").trim().replace(/\s+/g, " ");

export function reviewSubjectsAgainstCurriculum(
  subjects: readonly Subject[],
  programs: readonly Program[],
  curriculum: readonly CurriculumProgram[],
  extra: readonly SubjectSource[] = [],
  curriculumSource: Omit<SubjectSource, "colleges"> = { source: "ไฟล์หลักสูตร 4 ปี" },
): SubjectReview[] {
  const pool = (collegeCode: string): SubjectCandidate[] => [
    ...(curriculum.find((item) => item.collegeCode === collegeCode)?.subjects ?? []).map((item) => ({ code: item.code, titleTh: item.titleTh, source: curriculumSource.source })),
    ...extra.flatMap((file) => (file.colleges.find((item) => item.collegeCode === collegeCode)?.subjects ?? []).map((item) => ({ code: item.code, titleTh: item.titleTh, source: file.source }))),
  ];
  const sha = new Map([[curriculumSource.source, curriculumSource.sourceSha256], ...extra.map((file) => [file.source, file.sourceSha256] as const)]);

  return subjects.map((subject): SubjectReview => {
    const pending = (reason: string, candidates: SubjectCandidate[] = []): SubjectReview => ({ subjectId: subject.id, status: "pending", reason, candidates });
    const program = programs.find((item) => item.id === subject.programId);
    if (!program || program.kind !== "credit_bank") return pending("ไม่ได้ผูกกับหลักสูตร Credit Bank");
    const parent = curriculum.find((item) => item.collegeCode === program.collegeCode);
    if (!parent) return pending("ไม่พบหลักสูตรของวิทยาลัยนี้ในไฟล์ Excel");
    if (parent.system !== "credit_bank") return pending("ไฟล์ Excel ระบุว่าหลักสูตรของวิทยาลัยนี้เป็น Residency ไม่ใช่ Credit Bank");

    const candidates = pool(program.collegeCode).filter((item) => item.code);
    const title = normalizeTitle(subject.titleTh);
    const exact = candidates.filter((item) => normalizeTitle(item.titleTh) === title);
    const codes = [...new Set(exact.map((item) => exactCode(item.code)))];
    const sources = [...new Set(exact.map((item) => item.source))];
    if (codes.length > 1) {
      return pending(`ไฟล์ให้รหัสไม่ตรงกัน (${codes.join(" / ")})${subject.code.trim() ? ` และรหัสในระบบคือ ${subject.code}` : ""}`, exact);
    }
    if (codes.length === 1) {
      const code = codes[0];
      if (!subject.code.trim()) {
        const taken = subjects.find((other) => other.id !== subject.id && other.programId === subject.programId && normalizeCode(other.code) === normalizeCode(code));
        if (taken) return pending(`รหัส ${code} ถูกใช้กับรายวิชาอื่นในระบบแล้ว (${taken.titleTh})`, exact);
        return { subjectId: subject.id, status: "imported", code, sources, codeSource: { files: sources.map((file) => ({ file, ...(sha.get(file) ? { sha256: sha.get(file)! } : {}) })) } };
      }
      if (normalizeCode(subject.code) !== normalizeCode(code)) return pending(`รหัสในระบบ (${subject.code}) ไม่ตรงกับไฟล์ (${code})`, exact);
      // รหัสที่ระบบเติมจากไฟล์ (มี codeSource) แสดงเป็น Imported เพื่อให้ตรวจย้อนได้
      return subject.codeSource
        ? { subjectId: subject.id, status: "imported", code: subject.code, sources, codeSource: subject.codeSource }
        : { subjectId: subject.id, status: "confirmed", code: subject.code, sources };
    }
    const sameCode = subject.code.trim() ? candidates.filter((item) => normalizeCode(item.code) === normalizeCode(subject.code)) : [];
    if (sameCode.length) return pending("รหัสตรงกับไฟล์ แต่ชื่อรายวิชาไม่ตรง", sameCode);
    const similar = title ? candidates.filter((item) => normalizeTitle(item.titleTh) && (normalizeTitle(item.titleTh).includes(title) || title.includes(normalizeTitle(item.titleTh)))) : [];
    return similar.length ? pending("ชื่อใกล้เคียงแต่ไม่ตรงกับไฟล์", similar) : pending("ไม่พบรายวิชานี้ในไฟล์ Excel");
  });
}

/** ใส่รหัสที่ได้จากไฟล์ (Imported) ให้รายวิชาที่ยังไม่มีรหัส พร้อมแหล่งไฟล์ + SHA-256 — รายการอื่นคงเดิม */
export function applyImportedCodes(subjects: readonly Subject[], reviews: readonly SubjectReview[]): Subject[] {
  const imported = new Map(reviews.flatMap((review) => (review.status === "imported" ? [[review.subjectId, review] as const] : [])));
  return subjects.map((subject) => {
    const review = imported.get(subject.id);
    return review && !subject.code.trim() ? { ...subject, code: review.code, codeSource: review.codeSource } : subject;
  });
}
