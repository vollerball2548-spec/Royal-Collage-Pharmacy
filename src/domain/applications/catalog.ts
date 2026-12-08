import { COLLEGE_OPTIONS, type CollegeCode } from "@/roles/shared/data/college-directory";
import { prefillAnswers } from "@/domain/forms/prefill";
import type { FormContext, FormTemplate } from "@/domain/forms/schema";
import { approvalExamTemplate, entranceTemplate, studyTemplate } from "@/domain/forms/templates";
import { applicantPrefillSource } from "@/domain/forms/templates/applicant-fields";
import { programOfferings, type ProgramOffering } from "@/roles/shared/features/admissions/program-offerings";
import type { ApplicantProfile } from "@/roles/shared/features/applicant/profile";
import { applicantFullName } from "@/roles/shared/features/applicant/profile";
import { courseCatalog, type ShortCourseDefinition } from "@/roles/shared/features/courses/course-catalog";
import { shortCourseFee } from "@/roles/shared/features/short-course/workflow";
import { RESIDENCY_TUITION_PER_TERM } from "@/domain/training/guide";
import { syncDocuments } from "./workflow";
import type { Application, ApplicationActor, ApplicationKind, CouncilProfileVerification } from "./model";

/** หลักสูตรในเส้นทาง "สมัครเรียน": Short Course (ต่อยอด/ไม่ต่อยอด) และวุฒิบัตรระบบ Credit Bank */
export function studyOfferings(extra: readonly ProgramOffering[] = []) {
  return [...programOfferings, ...extra].filter((item) => item.admissionMethod === "direct_enrollment");
}

/** หลักสูตรที่ต้องสอบคัดเลือก: ป.ชั้นสูง 1 ปี และวุฒิบัตร 4 ปี (Residency) */
export function entranceOfferings() {
  return programOfferings.filter((item) => item.admissionMethod === "entrance_exam");
}

export function approvalOfferings() {
  return programOfferings.filter((item) => item.admissionMethod === "approval_exam");
}

/** หลักสูตรที่ใช้สร้างใบสมัคร — มาจาก Master Data (หรือ programOfferings เดิม) */
export type OfferingRef = Pick<ProgramOffering, "id" | "titleTh" | "collegeCode" | "creditBankEligible"> & Partial<Pick<ProgramOffering, "group" | "shortCourseId" | "examFee">>;

export function templateFor(kind: ApplicationKind, offering: Pick<ProgramOffering, "collegeCode">): FormTemplate {
  if (kind === "approval_exam") return approvalExamTemplate(offering.collegeCode);
  if (kind === "entrance_exam") return entranceTemplate;
  return studyTemplate;
}

export function templateForApplication(application: Pick<Application, "kind" | "collegeCode">) {
  return templateFor(application.kind, { collegeCode: application.collegeCode as CollegeCode });
}

/** ค่าธรรมเนียมจากแหล่งข้อมูลจริงเท่านั้น; ไม่มีอัตรา = undefined (เจ้าหน้าที่กำหนดก่อนเปิดชำระ) */
export function feesFor(kind: ApplicationKind, offering: OfferingRef): Application["fees"] {
  // shortcut: เก็บค่าลงทะเบียนเฉพาะภาคแรกตอนลงทะเบียน — ต้องทำรอบเก็บรายภาคเมื่อมีทะเบียนรายภาคการศึกษา
  if (kind === "entrance_exam" && offering.id === "board:วภท.") return { application: offering.examFee, tuition: RESIDENCY_TUITION_PER_TERM };
  if (kind !== "study") return { application: offering.examFee };
  const course = courseCatalog.find((item): item is ShortCourseDefinition => item.kind === "short_course" && item.id === offering.shortCourseId);
  // TODO(business): วุฒิบัตรระบบ Credit Bank และหลักสูตรจากคำขอเปิดหลักสูตรยังไม่มีอัตราค่าลงทะเบียน
  return { application: course ? shortCourseFee(course).amount : undefined };
}

export type StudyTrack = "cpe" | "credit_bank";

export function contextFor(kind: ApplicationKind, offering: OfferingRef, extra: { track?: StudyTrack; documents?: readonly string[] } = {}): FormContext {
  return {
    kind,
    collegeCode: offering.collegeCode,
    group: offering.group,
    creditBank: extra.track ? extra.track === "credit_bank" : offering.creditBankEligible,
    offeringId: offering.id,
    ...(extra.track ? { track: extra.track } : {}),
    // เอกสารที่รอบรับสมัครบังคับเพิ่ม → ช่องแนบไฟล์ที่มี visibleWhen ctx doc_<id>
    ...Object.fromEntries((extra.documents ?? []).map((id) => [`doc_${id}`, true])),
  };
}

export function createDraftApplication(input: {
  id: string;
  kind: ApplicationKind;
  offering: OfferingRef;
  profile: ApplicantProfile;
  actor: ApplicationActor;
  at: string;
  institution?: { id: string; name: string; code?: string };
  round?: { id: string; label: string; fee?: number; documents?: readonly string[] };
  track?: StudyTrack;
  subject?: { id: string; code: string; titleTh: string; credits?: number };
  councilVerification?: CouncilProfileVerification;
}): Application {
  const template = templateFor(input.kind, input.offering);
  const context = contextFor(input.kind, input.offering, { track: input.track, documents: input.round?.documents });
  const answers = prefillAnswers(template, applicantPrefillSource(input.profile));
  if (input.kind === "approval_exam") {
    answers.program = `${input.offering.titleTh} · ${COLLEGE_OPTIONS.find((college) => college.value === input.offering.collegeCode)?.name ?? input.offering.collegeCode}`;
  }
  return {
    id: input.id,
    kind: input.kind,
    templateId: template.id,
    templateVersion: template.version,
    applicantId: input.actor.userId,
    applicantName: applicantFullName(input.profile.person),
    licenseNumber: input.profile.license.licenseNumber,
    offeringId: input.offering.id,
    offeringTitle: input.offering.titleTh,
    collegeCode: input.offering.collegeCode,
    ...(input.institution ? { institutionId: input.institution.id, institutionName: input.institution.name, ...(input.institution.code ? { institutionCode: input.institution.code } : {}) } : {}),
    ...(input.round ? { roundId: input.round.id, roundLabel: input.round.label } : {}),
    // เก็บสำเนา ณ วันสมัคร — แก้ข้อมูลหลักภายหลังไม่กระทบรหัส/ชื่อวิชาในใบสมัครเดิม
    ...(input.subject ? { subject: { ...input.subject } } : {}),
    ...(input.councilVerification ? { councilVerification: input.councilVerification } : {}),
    context,
    answers,
    documents: syncDocuments(template, answers, context),
    // ค่าธรรมเนียมของรอบ (ตั้งโดยเจ้าหน้าที่ราชวิทยาลัย) มาก่อนอัตราจากแหล่งข้อมูลเดิม
    fees: { ...feesFor(input.kind, input.offering), ...(input.round?.fee !== undefined ? { application: input.round.fee } : {}) },
    payments: [],
    status: "draft",
    createdAt: input.at,
    updatedAt: input.at,
    history: [{ at: input.at, actorId: input.actor.userId, actorName: input.actor.userName, actorRole: input.actor.role, action: "create", to: "draft" }],
  };
}
