import type { CouncilProfileVerification } from "@/domain/applications/model";
import { currentApplicantProfile, type ApplicantProfile } from "@/roles/shared/features/applicant/profile";

/**
 * Adapter ดึงข้อมูลผู้ประกอบวิชาชีพจากระบบทะเบียนสภาเภสัชกรรมด้วยเลขใบอนุญาต
 * รอบนี้ใช้ MockCouncilRegistryAdapter เท่านั้น — ยังไม่มีการเชื่อม API ของสภาฯ
 */
export interface LicenseNumber {
  prefix: "ภ.";
  digits: string;
}

/** แยก prefix "ภ." ออกจากตัวเลข: รับ "ภ.12345", "ภ 12345", "12345" — คืน undefined เมื่อไม่ใช่ตัวเลขล้วน */
export function parseLicenseNumber(input: string): LicenseNumber | undefined {
  const digits = input.trim().replace(/^ภ\.?\s*/, "").replace(/[\s-]/g, "");
  return /^\d{1,8}$/.test(digits) ? { prefix: "ภ.", digits } : undefined;
}

export function formatLicenseNumber(license: LicenseNumber) {
  return `${license.prefix}${license.digits}`;
}

export type RegistryLookup =
  | { status: "found"; profile: ApplicantProfile; license: LicenseNumber; verification: CouncilProfileVerification }
  | { status: "not_found" }
  | { status: "invalid"; message: string };

export interface CouncilRegistryAdapter {
  readonly name: string;
  lookup(input: string): Promise<RegistryLookup>;
}

/** ตรวจสถานะใบอนุญาต (ใช้งานได้ / หมดอายุ / ถูกพักใช้) — ผู้สมัครไม่ต้องแนบหลักฐานเอง */
export interface CouncilProfileVerificationAdapter {
  readonly name: string;
  verify(license: LicenseNumber): Promise<CouncilProfileVerification>;
}

/** mock: ถือว่า verified และใบอนุญาตใช้งานได้ — ไม่สร้างวันหมดอายุขึ้นเอง */
export class MockCouncilProfileVerificationAdapter implements CouncilProfileVerificationAdapter {
  readonly name = "mock";

  constructor(private readonly now: () => Date = () => new Date()) {}

  async verify(): Promise<CouncilProfileVerification> {
    // TODO(business): วันหมดอายุและสถานะพักใช้ต้องมาจาก API สภาฯ — ยังไม่ทราบรูปแบบข้อมูล
    return { status: "verified", licenseStatus: "active", suspended: false, checkedAt: this.now().toISOString(), source: this.name };
  }
}

/** คืนข้อมูลผู้ใช้เดโม่เมื่อเลขตรงกับเลขใบอนุญาตของผู้ใช้ที่ล็อกอิน — ไม่มีข้อมูลบุคคลจริง */
export class MockCouncilRegistryAdapter implements CouncilRegistryAdapter {
  readonly name = "mock";

  constructor(
    private readonly profile: () => ApplicantProfile = currentApplicantProfile,
    private readonly verifier: CouncilProfileVerificationAdapter = new MockCouncilProfileVerificationAdapter(),
  ) {}

  async lookup(input: string): Promise<RegistryLookup> {
    const license = parseLicenseNumber(input);
    if (!license) return { status: "invalid", message: "เลขใบอนุญาตต้องเป็นตัวเลข (ไม่ต้องพิมพ์ ภ.)" };
    const profile = this.profile();
    const own = parseLicenseNumber(profile.license.licenseNumber);
    if (!own || own.digits !== license.digits) return { status: "not_found" };
    return { status: "found", profile, license, verification: await this.verifier.verify(license) };
  }
}

// shortcut: ใช้ mock ทั้งระบบ — เปลี่ยนเป็น adapter ที่เรียก API ทะเบียนสภาฯ เมื่อได้สิทธิ์เชื่อมต่อ
export const councilRegistry: CouncilRegistryAdapter = new MockCouncilRegistryAdapter();
