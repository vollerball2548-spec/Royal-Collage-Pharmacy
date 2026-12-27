import type { KeyValueStore } from "@/data/applications/repository";
import { ORGANISATIONS, hasResourceScope } from "@/roles/shared/features/roles/access-model";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";

import {
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_GALLERY_MAX,
  ANNOUNCEMENT_IMAGE_TYPES,
  AnnouncementError,
  type Announcement,
  type AnnouncementAttachment,
  type AnnouncementCategory,
  type CreateAnnouncementInput,
} from "./model";
import { DEFAULT_ANNOUNCEMENTS } from "./seed";
import { NEWS_ANNOUNCEMENTS } from "./seed-news";

export const ANNOUNCEMENT_STORAGE_KEY = "pcor_announcements_v1";

type AnnouncementLock = <T>(operation: () => T) => Promise<T>;

interface AnnouncementRepositoryOptions {
  readonly store: KeyValueStore;
  readonly getSession: () => PortalSession | null;
  readonly makeId: () => string;
  readonly now?: () => Date;
  readonly notify?: () => void;
  readonly withWriteLock?: AnnouncementLock;
}

const CATEGORY_IDS: readonly string[] = ANNOUNCEMENT_CATEGORIES.map(({ id }) => id);

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function isCategory(value: unknown): value is AnnouncementCategory {
  return typeof value === "string" && CATEGORY_IDS.includes(value);
}

function normalizeAttachment(value: unknown): AnnouncementAttachment | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "object") throw new AnnouncementError("invalid_input", "ข้อมูลไฟล์แนบไม่ถูกต้อง");
  const attachment = value as Partial<AnnouncementAttachment>;
  const name = readText(attachment.name);
  const type = readText(attachment.type);
  const ref = readText(attachment.ref);
  const url = readText(attachment.url);
  if (!name) throw new AnnouncementError("invalid_input", "กรุณาระบุชื่อไฟล์แนบ");
  if (type !== "application/pdf" && !name.toLowerCase().endsWith(".pdf")) {
    throw new AnnouncementError("invalid_input", "รองรับเฉพาะไฟล์ PDF เท่านั้น");
  }
  if (!ref && !url) throw new AnnouncementError("invalid_input", "ไม่พบไฟล์แนบของประกาศ");
  if (url && !/^(https?:\/\/|\/)/.test(url)) {
    throw new AnnouncementError("invalid_input", "ลิงก์ไฟล์แนบไม่ถูกต้อง");
  }
  const size = typeof attachment.size === "number" && Number.isFinite(attachment.size) && attachment.size >= 0
    ? attachment.size
    : 0;
  return {
    name,
    type: "application/pdf",
    size,
    ...(ref ? { ref } : {}),
    ...(url ? { url } : {}),
  };
}

function normalizeImage(value: unknown): AnnouncementAttachment | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "object") throw new AnnouncementError("invalid_input", "ข้อมูลรูปภาพไม่ถูกต้อง");
  const image = value as Partial<AnnouncementAttachment>;
  const name = readText(image.name);
  const type = readText(image.type);
  const ref = readText(image.ref);
  const url = readText(image.url);
  if (!name) throw new AnnouncementError("invalid_input", "กรุณาระบุชื่อไฟล์รูปภาพ");
  if (!(ANNOUNCEMENT_IMAGE_TYPES as readonly string[]).includes(type)) {
    throw new AnnouncementError("invalid_input", "รูปภาพรองรับเฉพาะไฟล์ JPG และ PNG");
  }
  if (!ref && !url) throw new AnnouncementError("invalid_input", "ไม่พบไฟล์รูปภาพของประกาศ");
  if (url && !/^(https?:\/\/|\/)/.test(url)) {
    throw new AnnouncementError("invalid_input", "ลิงก์รูปภาพไม่ถูกต้อง");
  }
  const size = typeof image.size === "number" && Number.isFinite(image.size) && image.size >= 0 ? image.size : 0;
  return { name, type, size, ...(ref ? { ref } : {}), ...(url ? { url } : {}) };
}

export function normalizeAnnouncementInput(input: CreateAnnouncementInput): CreateAnnouncementInput {
  const title = readText(input?.title);
  if (!title) throw new AnnouncementError("invalid_input", "กรุณาระบุชื่อประกาศ");
  if (title.length > 200) throw new AnnouncementError("invalid_input", "ชื่อประกาศต้องไม่เกิน 200 ตัวอักษร");
  const summary = readText(input?.summary);
  if (!summary) throw new AnnouncementError("invalid_input", "กรุณาระบุสรุปประกาศ");
  if (summary.length > 600) throw new AnnouncementError("invalid_input", "สรุปประกาศต้องไม่เกิน 600 ตัวอักษร");
  if (!isCategory(input?.category)) throw new AnnouncementError("invalid_input", "หมวดหมู่ประกาศไม่ถูกต้อง");
  const publishedAt = readText(input.publishedAt);
  if (!publishedAt || !Number.isFinite(Date.parse(publishedAt))) {
    throw new AnnouncementError("invalid_input", "กรุณาระบุวันที่เผยแพร่ให้ถูกต้อง");
  }
  const body = readText(input.body);
  if (body.length > 5000) throw new AnnouncementError("invalid_input", "รายละเอียดประกาศต้องไม่เกิน 5,000 ตัวอักษร");
  if (input.gallery !== undefined && !Array.isArray(input.gallery)) {
    throw new AnnouncementError("invalid_input", "ข้อมูลอัลบั้มรูปไม่ถูกต้อง");
  }
  const gallery = (input.gallery ?? []).map((item) => {
    const image = normalizeImage(item);
    if (!image) throw new AnnouncementError("invalid_input", "ข้อมูลอัลบั้มรูปไม่ถูกต้อง");
    return image;
  });
  if (gallery.length > ANNOUNCEMENT_GALLERY_MAX) {
    throw new AnnouncementError("invalid_input", `อัลบั้มรูปใส่ได้ไม่เกิน ${ANNOUNCEMENT_GALLERY_MAX} รูป`);
  }
  return {
    title,
    category: input.category,
    summary,
    ...(body ? { body } : {}),
    publishedAt: new Date(publishedAt).toISOString(),
    pinned: Boolean(input.pinned),
    ...(input.attachment ? { attachment: normalizeAttachment(input.attachment) } : {}),
    ...(input.image ? { image: normalizeImage(input.image) } : {}),
    ...(gallery.length ? { gallery } : {}),
  };
}

function isAuthor(value: unknown): value is Announcement["createdBy"] {
  if (!value || typeof value !== "object") return false;
  const author = value as Partial<Announcement["createdBy"]>;
  return Boolean(readText(author.userId) && readText(author.userName));
}

function isStoredAnnouncement(value: unknown): value is Announcement {
  if (!value || typeof value !== "object") return false;
  const item = value as Announcement;
  if (!readText(item.id)) return false;
  if (!isAuthor(item.createdBy)) return false;
  if (!readText(item.createdAt) || !Number.isFinite(Date.parse(item.createdAt))) return false;
  if (!readText(item.updatedAt) || !Number.isFinite(Date.parse(item.updatedAt))) return false;
  normalizeAnnouncementInput(item);
  return true;
}

type ReadStore = Pick<KeyValueStore, "getItem">;

function readAnnouncements(store: ReadStore): Announcement[] {
  try {
    const raw = store.getItem(ANNOUNCEMENT_STORAGE_KEY);
    if (raw === null) return DEFAULT_ANNOUNCEMENTS.map((item) => ({ ...item }));
    const items: unknown = JSON.parse(raw);
    if (!Array.isArray(items) || !items.every(isStoredAnnouncement) ||
        new Set(items.map(({ id }) => id)).size !== items.length) {
      throw new Error("Invalid announcement storage");
    }
    return items;
  } catch {
    throw new AnnouncementError("storage", "อ่านข้อมูลประกาศไม่สำเร็จ");
  }
}

function sortAnnouncements(items: readonly Announcement[]) {
  return [...items].sort((left, right) => {
    if (Boolean(left.pinned) !== Boolean(right.pinned)) return left.pinned ? -1 : 1;
    return right.publishedAt.localeCompare(left.publishedAt) || left.id.localeCompare(right.id);
  });
}

/** ประกาศเริ่มต้นที่ admin ยังไม่เคยแก้ */
const isUntouchedSeed = (item: Announcement) => item.createdBy.userId === "seed" && item.updatedAt === item.createdAt;

/** ข่าวสำหรับหน้าข่าวสาร: ทุกประกาศ ยกเว้นประกาศตัวอย่างของหมวดอื่นที่ admin ยังไม่เคยแก้ (ยังเห็นในหน้าดาวน์โหลด) */
export const newsOnly = (items: readonly Announcement[]) =>
  items.filter((item) => !isUntouchedSeed(item) || NEWS_ANNOUNCEMENTS.some(({ id }) => id === item.id));

export const ANNOUNCEMENT_SEED_REV_KEY = "pcor_announcements_seed_rev";
/** เพิ่มเลขนี้เมื่อแก้ข้อความหรือเพิ่มประกาศเริ่มต้นใน seed */
export const ANNOUNCEMENT_SEED_REV = "4";

/**
 * เครื่องที่เคยบันทึกประกาศไว้แล้วจะไม่เห็น seed ชุดใหม่ — เติมรายการ seed ที่ยังไม่มีให้ครั้งเดียวต่อ revision
 * และอัปเดตข้อความของ seed ที่ admin ยังไม่เคยแก้ให้เป็นรุ่นล่าสุด (เครื่องที่ได้ seed ครบตั้งแต่ rev 2 แล้วจะไม่เติมซ้ำ
 * ประกาศที่ admin ลบจึงไม่กลับมา) rev 4 เปลี่ยนข่าวตัวอย่างเป็นข่าวจริง 6 เรื่อง: เอาข่าวตัวอย่างที่ admin ไม่เคยแก้ออก
 * แล้วเติมข่าวใหม่ คืนค่า true เมื่อมีการเขียนข้อมูล
 */
export function mergeNewSeedAnnouncements(store: KeyValueStore) {
  const storedRev = store.getItem(ANNOUNCEMENT_SEED_REV_KEY);
  if (storedRev === ANNOUNCEMENT_SEED_REV) return false;
  const raw = store.getItem(ANNOUNCEMENT_STORAGE_KEY);
  let changed = false;
  if (raw !== null) {
    const items = readAnnouncements(store).flatMap((item) => {
      if (!isUntouchedSeed(item)) return [item];
      return DEFAULT_ANNOUNCEMENTS.find(({ id }) => id === item.id) ?? [];
    });
    const ids = new Set(items.map(({ id }) => id));
    const missing = (Number(storedRev) >= 2 ? NEWS_ANNOUNCEMENTS : DEFAULT_ANNOUNCEMENTS).filter(({ id }) => !ids.has(id));
    const next = JSON.stringify([...items, ...missing]);
    if (next !== raw) {
      store.setItem(ANNOUNCEMENT_STORAGE_KEY, next);
      changed = true;
    }
  }
  store.setItem(ANNOUNCEMENT_SEED_REV_KEY, ANNOUNCEMENT_SEED_REV);
  return changed;
}

/** ประกาศที่แสดงบนหน้า Landing Page — เรียงประกาศปักหมุดก่อน แล้วเรียงตามวันที่เผยแพร่ */
export function listPublicAnnouncements(store: ReadStore) {
  return sortAnnouncements(readAnnouncements(store));
}

/** เฉพาะเจ้าหน้าที่ราชวิทยาลัยส่วนกลางและผู้ดูแลระบบเท่านั้นที่จัดการประกาศได้ */
export function canManageAnnouncements(session: PortalSession | null) {
  if (!session) return false;
  if (session.role === "super_admin") return true;
  return session.role === "royal_college_staff" &&
    session.organisation.id === ORGANISATIONS.royalCollege.id &&
    hasResourceScope(session.resourceScopes, "staff:central");
}

function assertManager(session: PortalSession | null) {
  if (!canManageAnnouncements(session)) {
    throw new AnnouncementError("forbidden", "ไม่มีสิทธิ์จัดการประกาศ");
  }
  return session!;
}

export function createAnnouncementRepository({
  store, getSession, makeId, now = () => new Date(), notify, withWriteLock = async (operation) => operation(),
}: AnnouncementRepositoryOptions) {
  function persist(items: readonly Announcement[]) {
    try {
      store.setItem(ANNOUNCEMENT_STORAGE_KEY, JSON.stringify(items));
    } catch {
      throw new AnnouncementError("storage", "บันทึกประกาศไม่สำเร็จ");
    }
    notify?.();
  }

  return {
    listAnnouncements() {
      return sortAnnouncements(readAnnouncements(store));
    },
    createAnnouncement(input: CreateAnnouncementInput) {
      return withWriteLock(() => {
        const session = assertManager(getSession());
        const items = readAnnouncements(store);
        const normalized = normalizeAnnouncementInput(input);
        const at = now().toISOString();
        const item: Announcement = {
          ...normalized,
          id: makeId(),
          createdAt: at,
          updatedAt: at,
          createdBy: { userId: session.userId, userName: session.displayName },
        };
        if (items.some(({ id }) => id === item.id)) {
          throw new AnnouncementError("storage", "สร้างหมายเลขประกาศไม่สำเร็จ");
        }
        persist([item, ...items]);
        return item;
      });
    },
    updateAnnouncement(id: string, input: CreateAnnouncementInput) {
      return withWriteLock(() => {
        assertManager(getSession());
        const items = readAnnouncements(store);
        const existing = items.find((item) => item.id === id);
        if (!existing) throw new AnnouncementError("not_found", "ไม่พบประกาศที่ต้องการแก้ไข");
        const next: Announcement = {
          ...normalizeAnnouncementInput(input),
          id: existing.id,
          createdAt: existing.createdAt,
          updatedAt: now().toISOString(),
          createdBy: existing.createdBy,
          ...(existing.slug ? { slug: existing.slug } : {}),
          ...(existing.source ? { source: existing.source } : {}),
        };
        persist(items.map((item) => item.id === id ? next : item));
        return next;
      });
    },
    removeAnnouncement(id: string) {
      return withWriteLock(() => {
        assertManager(getSession());
        const items = readAnnouncements(store);
        const existing = items.find((item) => item.id === id);
        if (!existing) throw new AnnouncementError("not_found", "ไม่พบประกาศที่ต้องการลบ");
        persist(items.filter((item) => item.id !== id));
        return existing;
      });
    },
  };
}
