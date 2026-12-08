export const ANNOUNCEMENT_CATEGORIES = [
  { id: "recruitment", label: "ประกาศรับสมัคร" },
  { id: "exam_eligibility", label: "ประกาศรายชื่อผู้มีสิทธิ์สอบ" },
  { id: "exam_results", label: "ประกาศผลสอบ" },
  { id: "training_certification", label: "ประกาศรับรองรายชื่อผู้ผ่านการฝึกอบรม" },
  { id: "downloads", label: "เอกสารดาวน์โหลด" },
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
}

export interface Announcement extends CreateAnnouncementInput {
  readonly id: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly createdBy: AnnouncementAuthor;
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
