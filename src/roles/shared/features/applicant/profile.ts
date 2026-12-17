import { profileData } from "@/roles/shared/data";
import { currentMemberPassport, NEW_APPLICANT_USER_ID } from "@/roles/shared/member/domain/member";
import { readPortalSession } from "@/roles/shared/features/roles/mock-login";

/**
 * ข้อมูลผู้สมัครกลาง (person_profile / professional_license / employment_history / education_history)
 * ทุกใบสมัครอ่านจากชุดนี้ และเก็บเฉพาะ snapshot ณ วันยื่น — ไม่เก็บข้อมูลส่วนบุคคลซ้ำเป็นแหล่งข้อมูลหลัก
 */

export interface PostalAddress {
  houseNo: string;
  moo: string;
  soi: string;
  road: string;
  subdistrict: string;
  district: string;
  province: string;
  postalCode: string;
}

export const MARITAL_STATUS_OPTIONS = ["โสด", "สมรส", "อื่นๆ"] as const;
export type MaritalStatus = (typeof MARITAL_STATUS_OPTIONS)[number];

export interface PersonProfile {
  title: string;
  firstNameTh: string;
  lastNameTh: string;
  firstNameEn: string;
  lastNameEn: string;
  citizenId: string;
  birthDate: string;
  maritalStatus: MaritalStatus;
  email: string;
  mobilePhone: string;
  /** ที่อยู่ที่ติดต่อได้สะดวกที่สุด */
  contactAddress: PostalAddress;
}

export interface ProfessionalLicense {
  licenseNumber: string;
  /** ปีที่ได้รับใบอนุญาต (พ.ศ.) */
  issuedYearBe: string;
}

export interface EmploymentRecord {
  id: string;
  /** ตำแหน่ง / ระดับ / สังกัดหน่วยงาน */
  position: string;
  organisation: string;
  responsibilities: string;
  /** ระยะเวลา (ปี-เดือน) ตามแบบฟอร์ม */
  duration: string;
  current: boolean;
}

export const EDUCATION_LEVELS = ["ปริญญาตรี", "ปริญญาโท", "ปริญญาเอก", "หนังสืออนุมัติ / วุฒิบัตรอื่น"] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export interface EducationRecord {
  level: EducationLevel;
  institution: string;
  /** ระหว่างปี (พ.ศ.) */
  years: string;
  /** ปริญญา / วุฒิที่ได้รับ / สาขาวิชา */
  qualification: string;
}

export interface CurrentWorkplace {
  position: string;
  organisation: string;
  address: PostalAddress;
  phone: string;
  fax: string;
  email: string;
}

export interface ApplicantProfile {
  person: PersonProfile;
  license: ProfessionalLicense;
  workplace: CurrentWorkplace;
  employment: EmploymentRecord[];
  education: EducationRecord[];
}

export interface ApplicantSnapshot extends ApplicantProfile {
  capturedAt: string;
}

export function emptyAddress(): PostalAddress {
  return { houseNo: "", moo: "", soi: "", road: "", subdistrict: "", district: "", province: "", postalCode: "" };
}

/** ที่อยู่ตัวอย่างเมื่อโปรไฟล์ยังไม่มีที่อยู่ (mock — แทนด้วยข้อมูลทะเบียนสภาฯ เมื่อมี API) */
export const MOCK_CONTACT_ADDRESS: PostalAddress = {
  houseNo: "123", moo: "", soi: "สุขุมวิท 1", road: "สุขุมวิท", subdistrict: "คลองเตย", district: "คลองเตย", province: "กรุงเทพมหานคร", postalCode: "10110",
};

/**
 * แยกที่อยู่ข้อความเดียวของโปรไฟล์ (เช่น "123 ถ.สุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร 10110") เป็นช่องตามแบบฟอร์ม
 * ส่วนที่แยกไม่ได้ปล่อยว่างให้ผู้สมัครกรอกเอง
 */
export function parseThaiAddress(text: string | undefined): PostalAddress {
  const address = emptyAddress();
  const tokens = (text ?? "").trim().split(/\s+/).filter(Boolean);
  const take = (token: string, prefixes: readonly string[]) => {
    const prefix = prefixes.find((item) => token.startsWith(item) && token.length > item.length);
    return prefix ? token.slice(prefix.length).trim() : undefined;
  };
  tokens.forEach((token, index) => {
    let value: string | undefined;
    if (/^\d{5}$/.test(token)) address.postalCode = token;
    else if (index === 0 && /^\d[\d/-]*$/.test(token)) address.houseNo = token;
    else if ((value = take(token, ["เลขที่"]))) address.houseNo = value;
    else if ((value = take(token, ["หมู่ที่", "หมู่", "ม."]))) address.moo = value;
    else if ((value = take(token, ["ซอย", "ซ."]))) address.soi = value;
    else if ((value = take(token, ["ถนน", "ถ."]))) address.road = value;
    else if ((value = take(token, ["แขวง", "ตำบล", "ต."]))) address.subdistrict = value;
    else if ((value = take(token, ["เขต", "อำเภอ", "อ."]))) address.district = value;
    else if ((value = take(token, ["จังหวัด", "จ."]))) address.province = value;
    else if (token === "กรุงเทพมหานคร" || token === "กรุงเทพฯ") address.province = "กรุงเทพมหานคร";
  });
  return address;
}

function toMaritalStatus(value: string): MaritalStatus {
  return (MARITAL_STATUS_OPTIONS as readonly string[]).includes(value) ? value as MaritalStatus : "อื่นๆ";
}

/**
 * shortcut: mock — ผู้ใช้เดโม่คนเดียวจาก profileData; ที่อยู่ปัจจุบันแยกช่องจากข้อความเดียวของโปรไฟล์ (parseThaiAddress)
 * — เปลี่ยนเป็นข้อมูลจากทะเบียนสภาเภสัชกรรมเมื่อมี API
 */
/** บัญชี student1 — ข้อมูลสมมติทั้งหมด (ไม่ใช่บุคคลจริง) แทนข้อมูลที่ดึงจากทะเบียนสภาฯ */
const NEW_APPLICANT_ADDRESS: PostalAddress = { houseNo: "99/9", moo: "", soi: "", road: "พญาไท", subdistrict: "วังใหม่", district: "ปทุมวัน", province: "กรุงเทพมหานคร", postalCode: "10330" };
export const NEW_APPLICANT_PROFILE: ApplicantProfile = {
  person: {
    title: "ภญ.", firstNameTh: "กานดา", lastNameTh: "ทดลองใช้", firstNameEn: "Kanda", lastNameEn: "Tonglongchai",
    citizenId: "1-9999-00001-00-1", birthDate: "2 ก.พ. 2541", maritalStatus: "โสด",
    email: "kanda.demo@example.com", mobilePhone: "089-000-0001", contactAddress: NEW_APPLICANT_ADDRESS,
  },
  license: { licenseNumber: "ภ.99001", issuedYearBe: "2564" },
  workplace: { position: "เภสัชกร", organisation: "โรงพยาบาลตัวอย่าง", address: NEW_APPLICANT_ADDRESS, phone: "02-000-0001", fax: "", email: "" },
  employment: [{ id: "employment-current", position: "เภสัชกร (ปฏิบัติการ)", organisation: "โรงพยาบาลตัวอย่าง", responsibilities: "บริการจ่ายยาผู้ป่วยนอก", duration: "", current: true }],
  education: EDUCATION_LEVELS.map((level) => (
    level === "ปริญญาตรี"
      ? { level, institution: "จุฬาลงกรณ์มหาวิทยาลัย", years: "2559-2564", qualification: "เภสัชศาสตรบัณฑิต" }
      : { level, institution: "", years: "", qualification: "" }
  )),
};

export function currentApplicantProfile(): ApplicantProfile {
  if (typeof window !== "undefined" && readPortalSession()?.userId === NEW_APPLICANT_USER_ID) return structuredClone(NEW_APPLICANT_PROFILE);
  const info = profileData.personalInfo;
  const work = profileData.workHistory;
  const bachelors = profileData.education.bachelors;
  const issuedYear = /\d{4}/.exec(info.licenseIssueDate)?.[0] ?? "";
  // ที่อยู่ปัจจุบันจากโปรไฟล์ — ถ้ายังไม่มีใช้ที่อยู่ตัวอย่าง (mock)
  const contactAddress = info.address?.trim() ? parseThaiAddress(info.address) : { ...MOCK_CONTACT_ADDRESS };
  return {
    person: {
      title: info.title,
      firstNameTh: info.firstName,
      lastNameTh: info.lastName,
      firstNameEn: info.firstNameEn,
      lastNameEn: info.lastNameEn,
      citizenId: currentMemberPassport.identity.citizenId ?? "",
      birthDate: info.birthDate,
      maritalStatus: toMaritalStatus(info.maritalStatus),
      email: info.email,
      mobilePhone: info.phone,
      contactAddress,
    },
    license: { licenseNumber: info.licenseNumber, issuedYearBe: issuedYear },
    workplace: {
      position: work.position,
      organisation: work.currentWorkplace,
      // shortcut: ข้อมูลเดโม่สำหรับนำเสนอ — ที่อยู่ปัจจุบัน (ช่อง 4) + ช่องที่ว่างเติมจากที่อยู่ตัวอย่าง, โทรสารตัวอย่าง
      // ระบบจริงดึงจากทะเบียนสภาฯ ผ่าน councilRegistry แทนฟังก์ชันนี้
      address: { ...MOCK_CONTACT_ADDRESS, ...Object.fromEntries(Object.entries(contactAddress).filter(([, value]) => value)) },
      phone: work.workplacePhone,
      fax: "02-123-4568",
      email: "",
    },
    employment: [
      {
        id: "employment-current",
        position: `${work.position} (${work.level})`,
        organisation: work.currentWorkplace,
        responsibilities: work.responsibilities,
        duration: "",
        current: true,
      },
      ...work.previousJobs.map((job, index) => ({
        id: `employment-previous-${index + 1}`,
        position: job.position,
        organisation: job.workplace,
        responsibilities: "",
        duration: job.year,
        current: false,
      })),
    ],
    education: EDUCATION_LEVELS.map((level) => (
      level === "ปริญญาตรี"
        ? { level, institution: bachelors.institution, years: bachelors.graduationYear, qualification: bachelors.degree }
        : { level, institution: "", years: "", qualification: "" }
    )),
  };
}

export function applicantFullName(person: Pick<PersonProfile, "title" | "firstNameTh" | "lastNameTh">) {
  return `${person.title}${person.firstNameTh} ${person.lastNameTh}`.trim();
}

/** สำเนาแยกจากต้นฉบับ เพื่อให้ใบสมัครตรวจย้อนหลังได้แม้ Profile จะเปลี่ยนภายหลัง */
export function snapshotApplicant(profile: ApplicantProfile, capturedAt: string): ApplicantSnapshot {
  return { ...structuredClone(profile), capturedAt };
}

export function formatAddress(address: PostalAddress) {
  return [
    address.houseNo && `เลขที่ ${address.houseNo}`,
    address.moo && `หมู่ ${address.moo}`,
    address.soi && `ซอย ${address.soi}`,
    address.road && `ถนน ${address.road}`,
    address.subdistrict && `ตำบล/แขวง ${address.subdistrict}`,
    address.district && `อำเภอ/เขต ${address.district}`,
    address.province && `จังหวัด ${address.province}`,
    address.postalCode,
  ].filter(Boolean).join(" ");
}
