import { describe, expect, it, vi } from "vitest";

import { ORGANISATIONS, type OrganisationScope, type SystemRole } from "@/roles/shared/features/roles/access-model";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";

import type { CreateAnnouncementInput } from "./model";
import {
  ANNOUNCEMENT_STORAGE_KEY,
  canManageAnnouncements,
  createAnnouncementRepository,
  listPublicAnnouncements,
  ANNOUNCEMENT_SEED_REV_KEY,
  mergeNewSeedAnnouncements,
  newsOnly,
} from "./repository";
import { NEWS_ANNOUNCEMENTS } from "./seed-news";

const now = new Date("2026-12-08T00:00:00.000Z");

function session(
  role: SystemRole,
  organisation: OrganisationScope,
  scope: string,
  userId: string = role,
): PortalSession {
  return { role, organisation, resourceScopes: [scope], userId, signedInAt: now.toISOString(), displayName: userId };
}

const centralStaff = session("royal_college_staff", ORGANISATIONS.royalCollege, "staff:central");
const superAdmin = session("super_admin", ORGANISATIONS.system, "*");

const input: CreateAnnouncementInput = {
  title: " ประกาศรายชื่อผู้มีสิทธิ์สอบ ",
  category: "exam_eligibility",
  summary: "รายชื่อผู้มีสิทธิ์สอบประจำปี 2569",
  body: "รายละเอียดเพิ่มเติม",
  publishedAt: "2026-12-01T00:00:00.000Z",
  pinned: false,
  attachment: {
    name: "ประกาศ.pdf",
    type: "application/pdf",
    size: 1024,
    url: "/documents/programs/03-pharmacotherapy-board.pdf",
  },
};

function fixture() {
  const values = new Map<string, string>();
  const store = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
  };
  let actor: PortalSession | null = centralStaff;
  let clock = now;
  let id = 0;
  const notify = vi.fn();
  const repository = createAnnouncementRepository({
    store,
    getSession: () => actor,
    makeId: () => `announcement-${++id}`,
    now: () => clock,
    notify,
  });
  return {
    store,
    repository,
    notify,
    actAs(next: PortalSession | null) { actor = next; },
    setClock(next: Date) { clock = next; },
  };
}

describe("announcements", () => {
  it("shows seeded announcements before any edit", () => {
    const { store } = fixture();
    const announcements = listPublicAnnouncements(store);
    expect(announcements.length).toBeGreaterThanOrEqual(5);
    expect(announcements[0]?.pinned).toBe(true);
    expect(new Set(announcements.map(({ category }) => category))).toEqual(new Set([
      "recruitment", "exam_eligibility", "exam_results", "training_certification", "downloads", "news", "events", "knowledge",
    ]));
  });

  it("adds newly seeded announcements once to an existing store, then respects deletions", async () => {
    const { repository, store } = fixture();
    const created = await repository.createAnnouncement(input); // เครื่องนี้มีข้อมูลบันทึกไว้แล้ว
    const seeds = listPublicAnnouncements(store).filter(({ id }) => id !== created.id);
    store.setItem(ANNOUNCEMENT_STORAGE_KEY, JSON.stringify([created, seeds[0]])); // ข้อมูลรุ่นเก่า มี seed ไม่ครบ
    expect(mergeNewSeedAnnouncements(store)).toBe(true);
    expect(listPublicAnnouncements(store)).toHaveLength(seeds.length + 1);
    await repository.removeAnnouncement(seeds[1]!.id);
    expect(mergeNewSeedAnnouncements(store)).toBe(false);
    expect(listPublicAnnouncements(store).some(({ id }) => id === seeds[1]!.id)).toBe(false);
  });

  it("refreshes untouched seed text on a new revision without reviving deleted or overwriting edited seeds", () => {
    const { store } = fixture();
    const [untouched, edited] = listPublicAnnouncements(store).filter(({ id }) => id.startsWith("seed-"));
    store.setItem(ANNOUNCEMENT_STORAGE_KEY, JSON.stringify([
      { ...untouched, title: "ข้อความรุ่นเก่า" },
      { ...edited, title: "admin แก้เอง", updatedAt: now.toISOString() },
    ]));
    store.setItem(ANNOUNCEMENT_SEED_REV_KEY, "2");
    expect(mergeNewSeedAnnouncements(store)).toBe(true);
    const titles = listPublicAnnouncements(store).map(({ title }) => title);
    expect(titles.sort()).toEqual([untouched!.title, "admin แก้เอง", ...NEWS_ANNOUNCEMENTS.map(({ title }) => title)].sort());
  });

  it("swaps untouched sample news for the real news but keeps admin items, slug and source", async () => {
    const { repository, store } = fixture();
    const created = await repository.createAnnouncement({ ...input, category: "news" });
    const [recruitment] = listPublicAnnouncements(store).filter(({ category }) => category === "exam_eligibility");
    const sample = { ...recruitment!, id: "seed-news-n6", title: "ข่าวตัวอย่างเก่า", category: "news" };
    store.setItem(ANNOUNCEMENT_STORAGE_KEY, JSON.stringify([created, recruitment, sample]));
    store.setItem(ANNOUNCEMENT_SEED_REV_KEY, "3");
    mergeNewSeedAnnouncements(store);
    const all = listPublicAnnouncements(store);
    expect(all.some(({ id }) => id === "seed-news-n6")).toBe(false);
    expect(newsOnly(all).map(({ id }) => id).sort()).toEqual([created.id, ...NEWS_ANNOUNCEMENTS.map(({ id }) => id)].sort());

    const updated = await repository.updateAnnouncement("news-herbal-news", { ...input, title: "แก้หัวข้อ" });
    expect(updated).toMatchObject({ slug: "herbal-news", source: "Thai PBS Podcast รายการโรงหมอ" });
  });

  it("keeps a JPG/PNG cover image and rejects other image types", async () => {
    const { repository } = fixture();
    const image = { name: "cover.png", type: "image/png", size: 10, url: "/images/cover.png" };
    const created = await repository.createAnnouncement({ ...input, image });
    expect(created.image).toEqual(image);
    await expect(repository.createAnnouncement({ ...input, image: { ...image, name: "a.gif", type: "image/gif" } }))
      .rejects.toThrow("รูปภาพรองรับเฉพาะไฟล์ JPG และ PNG");
    await expect(repository.createAnnouncement({ ...input, image: { ...image, url: "javascript:alert(1)" } }))
      .rejects.toThrow("ลิงก์รูปภาพไม่ถูกต้อง");
  });

  it("keeps a gallery of up to 12 images", async () => {
    const { repository } = fixture();
    const image = { name: "g.png", type: "image/png", size: 10, url: "/images/g.png" };
    const created = await repository.createAnnouncement({ ...input, gallery: [image, image] });
    expect(created.gallery).toHaveLength(2);
    await expect(repository.createAnnouncement({ ...input, gallery: Array(13).fill(image) }))
      .rejects.toThrow("อัลบั้มรูปใส่ได้ไม่เกิน 12 รูป");
  });

  it("creates a normalized announcement and sorts pinned items first", async () => {
    const { repository, store, notify } = fixture();
    const created = await repository.createAnnouncement(input);
    expect(created).toMatchObject({
      id: "announcement-1",
      title: "ประกาศรายชื่อผู้มีสิทธิ์สอบ",
      category: "exam_eligibility",
      pinned: false,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: { userId: "royal_college_staff", userName: "royal_college_staff" },
    });
    expect(listPublicAnnouncements(store)[0]?.pinned).toBe(true);

    const pinned = await repository.createAnnouncement({ ...input, title: "ประกาศปักหมุด", pinned: true, publishedAt: "2027-01-01T00:00:00.000Z" });
    expect(listPublicAnnouncements(store)[0]?.id).toBe(pinned.id);
    expect(notify).toHaveBeenCalledTimes(2);
    expect(JSON.parse(store.getItem(ANNOUNCEMENT_STORAGE_KEY)!)).toHaveLength(listPublicAnnouncements(store).length);
  });

  it("limits management to central royal staff and super admins", async () => {
    const { repository, actAs } = fixture();
    for (const actor of [
      null,
      session("royal_college_staff", ORGANISATIONS.royalCollege, "staff:finance"),
      session("student", ORGANISATIONS.siriraj, "student:self"),
      session("institution_admin", ORGANISATIONS.siriraj, `institution:${ORGANISATIONS.siriraj.id}`),
      session("president", ORGANISATIONS.therapeuticCollege, "signature:college"),
    ]) {
      actAs(actor);
      expect(canManageAnnouncements(actor)).toBe(false);
      await expect(repository.createAnnouncement(input)).rejects.toMatchObject({ code: "forbidden" });
    }

    actAs(superAdmin);
    expect(canManageAnnouncements(superAdmin)).toBe(true);
    await expect(repository.createAnnouncement(input)).resolves.toMatchObject({ title: "ประกาศรายชื่อผู้มีสิทธิ์สอบ" });
  });

  it("updates content while keeping identity and deletes the announcement", async () => {
    const { repository, actAs, setClock } = fixture();
    const created = await repository.createAnnouncement(input);
    setClock(new Date("2026-12-09T00:00:00.000Z"));
    actAs(superAdmin);
    const updated = await repository.updateAnnouncement(created.id, {
      ...input,
      title: "แก้ไขประกาศ",
      pinned: true,
      attachment: undefined,
    });
    expect(updated).toMatchObject({
      id: created.id,
      title: "แก้ไขประกาศ",
      pinned: true,
      createdAt: created.createdAt,
      updatedAt: "2026-12-09T00:00:00.000Z",
      createdBy: created.createdBy,
    });
    expect(updated.attachment).toBeUndefined();

    await repository.removeAnnouncement(created.id);
    expect(repository.listAnnouncements().some(({ id }) => id === created.id)).toBe(false);
    await expect(repository.removeAnnouncement(created.id)).rejects.toMatchObject({ code: "not_found" });
  });

  it("rejects invalid input and invalid stored data", async () => {
    const { repository } = fixture();
    await expect(repository.createAnnouncement({ ...input, title: " " })).rejects.toMatchObject({ code: "invalid_input" });
    await expect(repository.createAnnouncement({ ...input, category: "unknown" as never })).rejects.toMatchObject({ code: "invalid_input" });
    await expect(repository.createAnnouncement({
      ...input,
      attachment: { name: "a.png", type: "image/png", size: 10, url: "/a.png" },
    })).rejects.toMatchObject({ code: "invalid_input" });

    const broken = {
      getItem: () => JSON.stringify([{ id: "x" }]),
    };
    expect(() => listPublicAnnouncements(broken)).toThrowError(/อ่านข้อมูลประกาศ/);
  });

  it("keeps the previous list when storage fails", async () => {
    const { repository, store } = fixture();
    await repository.createAnnouncement(input);
    const before = repository.listAnnouncements();
    store.setItem.mockImplementationOnce(() => { throw new Error("QuotaExceededError"); });
    await expect(repository.createAnnouncement({ ...input, title: "ประกาศใหม่" }))
      .rejects.toMatchObject({ code: "storage" });
    expect(repository.listAnnouncements()).toEqual(before);
  });
});
