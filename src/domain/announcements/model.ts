export const ANNOUNCEMENT_CATEGORIES = [
  { id: "recruitment", label: "ประกาศรับสมัคร" },
  { id: "exam_eligibility", label: "ประกาศรายชื่อผู้มีสิทธิ์สอบ" },
  { id: "exam_results", label: "ประกาศผลสอบ" },
  { id: "training_certification", label: "ประกาศรับรองรายชื่อผู้ผ่านการฝึกอบรม" },
  { id: "downloads", label: "เอกสารดาวน์โหลด" },
  { id: "news", label: "ข่าวประชาสัมพันธ์" },
  { id: "events", label: "กิจกรรมและการประชุม" },
  { id: "knowledge", label: "ความรู้สุขภาพ" },
] as const;

export type AnnouncementCategory = (typeof ANNOUNCEMENT_CATEGORIES)[number]["id"];

export function announcementCategoryLabel(category: AnnouncementCategory) {
  return ANNOUNCEMENT_CATEGORIES.find((item) => item.id === category)?.label ?? category;
}

/** ไฟล์แนบของประกาศ — เก็บได้ทั้งไฟล์ที่อัปโหลด (ref) และลิงก์ไฟล์สาธารณะ (url) */
export interface AnnouncementAttachment {
  readonly name: string;
  readonly type: string;
  readonly size: number;
  readonly ref?: string;
  readonly url?: string;
}

/** รูปภาพหน้าปกประกาศ/ข่าว (JPG, PNG) — เก็บแบบเดียวกับไฟล์แนบ */
export type AnnouncementImage = AnnouncementAttachment;
export const ANNOUNCEMENT_IMAGE_TYPES = ["image/jpeg", "image/png"] as const;
export const ANNOUNCEMENT_GALLERY_MAX = 12;

export interface AnnouncementAuthor {
  readonly userId: string;
  readonly userName: string;
}

export interface CreateAnnouncementInput {
  readonly title: string;
  readonly category: AnnouncementCategory;
  readonly summary: string;
  readonly body?: string;
  readonly publishedAt: string;
  readonly pinned?: boolean;
  readonly attachment?: AnnouncementAttachment;
  readonly image?: AnnouncementImage;
  /** รูปเพิ่มเติมที่แสดงในหน้ารายละเอียดข่าว */
  readonly gallery?: readonly AnnouncementImage[];
}

export interface Announcement extends CreateAnnouncementInput {
  readonly id: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly createdBy: AnnouncementAuthor;
  /** ชื่อใน URL ของข่าว ถ้าไม่มีใช้ id */
  readonly slug?: string;
  /** ที่มาของข่าว */
  readonly source?: string;
}

export class AnnouncementError extends Error {
  constructor(
    readonly code: "forbidden" | "not_found" | "invalid_input" | "storage",
    message: string,
  ) {
    super(message);
    this.name = "AnnouncementError";
  }
}
