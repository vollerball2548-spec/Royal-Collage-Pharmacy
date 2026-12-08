import type { FileValue } from "@/domain/forms/schema";
import { isFileValue } from "@/domain/forms/evaluate";
import { ORGANISATIONS, ORGANISATION_LIST, organisationContains } from "@/roles/shared/features/roles/access-model";

import type { Application, ApplicationActor } from "./model";
import { applicationCollegeOrganisationId, canReviewAsCollegePresident } from "./workflow";

/**
 * ขอบเขตงานของเจ้าหน้าที่: ราชวิทยาลัยเห็นทุกใบ; วิทยาลัย/สถาบันเห็นเฉพาะใบในองค์กรตน (ไม่รวมฉบับร่าง)
 * ใช้ร่วมกันทั้งคิวตรวจ หน้าสรุปงาน และการเปิดไฟล์แนบ
 */
export function inStaffScope(application: Application, role: string, organisationId: string) {
  if (application.status === "draft") return false;
  if (role === "royal_college_staff") return organisationId === ORGANISATIONS.royalCollege.id;
  if (role !== "institution_admin") return false;
  const scope = ORGANISATION_LIST.find((organisation) => organisation.id === organisationId);
  if (!scope) return false;
  if (scope.kind === "college") {
    const college = applicationCollegeOrganisationId(application);
    return Boolean(college && organisationContains(scope, college));
  }
  return scope.kind === "institution" && Boolean(application.institutionId && organisationContains(scope, application.institutionId));
}

/** ผู้สมัครเห็นเฉพาะไฟล์ของตน; เจ้าหน้าที่เห็นตามขอบเขตงาน */
export function canViewApplicationFiles(actor: ApplicationActor, application: Application) {
  if (actor.role === "student") return actor.userId === application.applicantId;
  if (actor.role === "president") return canReviewAsCollegePresident(actor, application);
  return inStaffScope(application, actor.role, actor.organisationId);
}

/**
 * ลบไฟล์จริงได้เฉพาะเจ้าของใบสมัครที่ยังเป็นฉบับร่าง — ใบที่ส่งแล้วต้องเก็บหลักฐานเดิมไว้ให้ตรวจย้อนหลัง
 */
export function canRemoveApplicationFiles(actor: ApplicationActor, application: Application) {
  return actor.role === "student" && actor.userId === application.applicantId && application.status === "draft";
}

function collect(value: unknown, refs: Set<string>) {
  if (isFileValue(value)) {
    if ((value as FileValue).ref) refs.add((value as FileValue).ref!);
    return;
  }
  if (Array.isArray(value)) value.forEach((item) => collect(item, refs));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => collect(item, refs));
}

/** reference ไฟล์ทั้งหมดที่ใบสมัครอ้างถึง (คำตอบ เอกสาร หลักฐานคุณสมบัติ ประกาศสภาฯ) */
export function applicationFileRefs(application: Pick<Application, "answers" | "documents" | "councilApproval" | "completionReport">) {
  const refs = new Set<string>();
  collect(application.answers, refs);
  collect(application.documents, refs);
  collect(application.councilApproval, refs);
  collect(application.completionReport, refs);
  return refs;
}

/**
 * ไฟล์ที่เก็บไว้แต่ไม่มีใบสมัครใดอ้างถึง (orphan) — เช่น แนบแล้วไม่ได้บันทึก หรือปิดแท็บกลางคัน
 * ต้องเก่ากว่า minAgeMs เพื่อไม่ลบไฟล์ที่เพิ่งแนบในฟอร์มที่ยังเปิดอยู่ (ยังไม่ได้บันทึกลงใบสมัคร)
 * ระเบียนรุ่นแรกที่ไม่มี storedAt ถือว่าเก่าพอ (สร้างก่อนมีการบันทึกเวลา)
 */
export const ORPHAN_MIN_AGE_MS = 24 * 60 * 60 * 1000;

export function orphanFileRefs(
  stored: readonly { ref: string; storedAt?: string }[],
  referenced: ReadonlySet<string>,
  now: string,
  minAgeMs = ORPHAN_MIN_AGE_MS,
) {
  const cutoff = Date.parse(now) - minAgeMs;
  if (!Number.isFinite(cutoff)) return [];
  return stored
    .filter((item) => !referenced.has(item.ref))
    .filter((item) => item.storedAt === undefined || Date.parse(item.storedAt) <= cutoff)
    .map((item) => item.ref);
}

/**
 * ref ทุกตัวที่ปรากฏในข้อความ (เช่น ค่าดิบทุก key ของ localStorage)
 * ใช้ค่าดิบแทนการ parse ใบสมัคร — ถ้าข้อมูลใบสมัครเสียบางส่วน ไฟล์ที่ยังถูกอ้างถึงจะไม่ถูกลบผิด
 */
export function refsInText(...texts: readonly string[]) {
  return new Set(texts.flatMap((text) => text.match(/pcor-file:[a-zA-Z0-9-]+/g) ?? []));
}

function stripFiles(value: unknown): unknown {
  if (isFileValue(value)) return undefined;
  if (Array.isArray(value)) return value.map(stripFiles);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).flatMap(([key, item]) => {
      const next = stripFiles(item);
      return next === undefined ? [] : [[key, next]];
    }));
  }
  return value;
}

/** ยกเลิกฉบับร่าง: ลบข้อมูลไฟล์ (metadata + ref) ออกจากคำตอบและรายการเอกสาร — ไฟล์จริงลบผ่าน releaseRemovedFiles */
export function withoutFiles(application: Application): Application {
  return {
    ...application,
    answers: stripFiles(application.answers) as Application["answers"],
    documents: application.documents.map((document) => {
      const next = { ...document };
      delete next.file;
      return next;
    }),
  };
}

/** ไฟล์ที่ใบสมัครเคยอ้างถึงแต่ฉบับใหม่ไม่อ้างถึงแล้ว */
export function removedFileRefs(before: Application, after: Application) {
  const next = applicationFileRefs(after);
  return [...applicationFileRefs(before)].filter((ref) => !next.has(ref));
}
