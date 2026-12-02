import { describe, expect, it, vi } from "vitest";

import type { AttachmentStorage } from "@/data/attachments/attachment-store";
import { cancelApplication, cleanupOrphanAttachments, releaseRemovedFiles } from "@/roles/shared/forms/application-files";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";

import {
  ORPHAN_MIN_AGE_MS,
  applicationFileRefs,
  canRemoveApplicationFiles,
  canViewApplicationFiles,
  inStaffScope,
  orphanFileRefs,
  refsInText,
  removedFileRefs,
  withoutFiles,
} from "./attachments";
import type { Application, ApplicationActor } from "./model";

const file = (ref?: string) => ({ name: "a.pdf", type: "application/pdf", size: 10, uploadedAt: "2026-11-27T00:00:00.000Z", ...(ref ? { ref } : {}) });

function application(patch: Partial<Application> = {}): Application {
  return {
    id: "APP-1", kind: "approval_exam", status: "under_review", applicantId: "member-1", collegeCode: "CPAT",
    answers: { photo: file("pcor-file:photo"), qualifications: { q1: { file: file("pcor-file:q1") } } },
    documents: [{ documentId: "photo", label: "รูปถ่าย", required: true, status: "pending", file: file("pcor-file:photo") }],
    payments: [], history: [],
    ...patch,
  } as Application;
}

const actor = (role: ApplicationActor["role"], organisationId: string, userId = "u"): ApplicationActor => ({ userId, userName: userId, role, organisationId });

describe("สิทธิ์ไฟล์แนบใบสมัคร", () => {
  it("ผู้สมัครเห็นเฉพาะไฟล์ของตน", () => {
    expect(canViewApplicationFiles(actor("student", "x", "member-1"), application())).toBe(true);
    expect(canViewApplicationFiles(actor("student", "x", "member-2"), application())).toBe(false);
  });

  it("เจ้าหน้าที่ระดับวิทยาลัย (institution_admin ขอบเขตวิทยาลัย) เห็นเฉพาะใบสมัครของวิทยาลัยตน; ราชวิทยาลัยเห็นทุกใบ; ไม่มีใครนอกจากผู้สมัครเห็นฉบับร่าง", () => {
    expect(canViewApplicationFiles(actor("institution_admin", ORGANISATIONS.administrationCollege.id), application())).toBe(true);
    expect(canViewApplicationFiles(actor("institution_admin", ORGANISATIONS.precisionMedicineCollege.id), application())).toBe(false);
    expect(canViewApplicationFiles(actor("royal_college_staff", ORGANISATIONS.royalCollege.id), application())).toBe(true);
    expect(inStaffScope(application({ status: "draft" }), "royal_college_staff", ORGANISATIONS.royalCollege.id)).toBe(false);
  });

  it("สถาบันเห็นเฉพาะใบที่เลือกสถาบันตน", () => {
    const app = application({ kind: "study", institutionId: ORGANISATIONS.siriraj.id });
    expect(canViewApplicationFiles(actor("institution_admin", ORGANISATIONS.siriraj.id), app)).toBe(true);
    expect(canViewApplicationFiles(actor("institution_admin", ORGANISATIONS.chula.id), app)).toBe(false);
  });

  it("ลบไฟล์จริงได้เฉพาะเจ้าของใบสมัครที่ยังเป็นฉบับร่าง", () => {
    const owner = actor("student", "x", "member-1");
    expect(canRemoveApplicationFiles(owner, application({ status: "draft" }))).toBe(true);
    expect(canRemoveApplicationFiles(owner, application({ status: "needs_revision" }))).toBe(false);
    expect(canRemoveApplicationFiles(actor("royal_college_staff", ORGANISATIONS.royalCollege.id), application({ status: "draft" }))).toBe(false);
  });

  it("รวบรวม ref จากคำตอบ เอกสาร หลักฐานคุณสมบัติ และประกาศสภาฯ; ใบสมัครเก่าที่ไม่มี ref ไม่พัง", () => {
    const app = application({ councilApproval: { decision: "approved", meetingNo: "1", announcementNo: "2", announcementFile: file("pcor-file:council"), recordedAt: "", recordedBy: "" } });
    expect([...applicationFileRefs(app)].sort()).toEqual(["pcor-file:council", "pcor-file:photo", "pcor-file:q1"]);
    expect(applicationFileRefs(application({ answers: { photo: file() }, documents: [] })).size).toBe(0);
  });
});

describe("releaseRemovedFiles", () => {
  const storage = (): AttachmentStorage & { removed: string[] } => {
    const removed: string[] = [];
    return { name: "memory", removed, put: async () => "", get: async () => new Blob(), remove: async (ref) => { removed.push(ref); }, list: async () => [] };
  };
  const auditActor = { userId: "member-1", userName: "ผู้สมัคร", role: "student" as const, organisation: ORGANISATIONS.royalCollege, resourceScopes: [] };

  it("ฉบับร่าง: ลบไฟล์ที่นำออกและบันทึก Audit Log ทีละไฟล์", async () => {
    const before = application({ status: "draft" });
    const after = application({ status: "draft", answers: { qualifications: { q1: { file: file("pcor-file:q1") } } }, documents: [] });
    const store = storage();
    const appendEvent = vi.fn();
    expect(removedFileRefs(before, after)).toEqual(["pcor-file:photo"]);
    await releaseRemovedFiles(actor("student", "x", "member-1"), auditActor, before, after, appendEvent, store);
    expect(store.removed).toEqual(["pcor-file:photo"]);
    expect(appendEvent).toHaveBeenCalledWith(expect.objectContaining({ action: "attachment.delete", resource: expect.objectContaining({ id: "pcor-file:photo" }) }));
  });

  it("ใบที่ส่งแล้ว: ไม่ลบไฟล์เดิม (เก็บหลักฐาน)", async () => {
    const store = storage();
    const appendEvent = vi.fn();
    await releaseRemovedFiles(actor("student", "x", "member-1"), auditActor, application({ status: "needs_revision" }), application({ answers: {}, documents: [] }), appendEvent, store);
    expect(store.removed).toEqual([]);
    expect(appendEvent).not.toHaveBeenCalled();
  });

  it("ยกเลิกฉบับร่าง: ลบ metadata ไฟล์ออกจากใบสมัคร แล้วลบไฟล์จริงทุกไฟล์พร้อม Audit Log", async () => {
    const owner = actor("student", "x", "member-1");
    const before = application({ status: "draft" });
    const cancelled = cancelApplication(before, owner, "2026-11-27T01:00:00.000Z");
    expect(cancelled.status).toBe("cancelled");
    expect(applicationFileRefs(cancelled).size).toBe(0);
    expect(JSON.stringify(cancelled.answers)).not.toContain("a.pdf");
    expect(cancelled.documents.every((document) => document.file === undefined)).toBe(true);

    const store = storage();
    const appendEvent = vi.fn();
    await releaseRemovedFiles(owner, auditActor, before, cancelled, appendEvent, store);
    expect(store.removed.sort()).toEqual(["pcor-file:photo", "pcor-file:q1"]);
    expect(appendEvent).toHaveBeenCalledTimes(2);
  });

  it("ยกเลิกใบที่ส่งแล้ว (รอชำระ): คงไฟล์และ metadata ไว้", async () => {
    const owner = actor("student", "x", "member-1");
    const before = application({ status: "awaiting_payment" });
    const cancelled = cancelApplication(before, owner, "2026-11-27T01:00:00.000Z");
    expect([...applicationFileRefs(cancelled)].sort()).toEqual(["pcor-file:photo", "pcor-file:q1"]);
    const store = storage();
    await releaseRemovedFiles(owner, auditActor, before, cancelled, vi.fn(), store);
    expect(store.removed).toEqual([]);
  });
});

describe("withoutFiles", () => {
  it("ลบเฉพาะไฟล์ คงคำตอบอื่น ลายเซ็น และผลตรวจเอกสาร", () => {
    const signature = { accepted: true, signedName: "ทดสอบ", signedAt: "2026-11-27T00:00:00.000Z" };
    const stripped = withoutFiles(application({ answers: { name: "ทดสอบ", photo: file("pcor-file:photo"), signature, rows: [{ position: "x", proof: file("pcor-file:row") }] } }));
    expect(stripped.answers).toEqual({ name: "ทดสอบ", signature, rows: [{ position: "x" }] });
    expect(stripped.documents).toEqual([{ documentId: "photo", label: "รูปถ่าย", required: true, status: "pending" }]);
  });
});

describe("orphan cleanup", () => {
  const now = "2026-11-28T00:00:00.000Z";
  const old = "2026-11-26T00:00:00.000Z";
  const fresh = new Date(Date.parse(now) - ORPHAN_MIN_AGE_MS + 60_000).toISOString();

  it("ลบเฉพาะไฟล์ที่ไม่มีใครอ้างถึงและเก่าพอ — ไฟล์ที่เพิ่งแนบ (ยังไม่บันทึก) ไม่ถูกลบ", () => {
    const stored = [
      { ref: "pcor-file:kept", storedAt: old },
      { ref: "pcor-file:old-orphan", storedAt: old },
      { ref: "pcor-file:fresh-orphan", storedAt: fresh },
      { ref: "pcor-file:legacy-orphan" },
    ];
    expect(orphanFileRefs(stored, new Set(["pcor-file:kept"]), now)).toEqual(["pcor-file:old-orphan", "pcor-file:legacy-orphan"]);
    expect(orphanFileRefs(stored, new Set(), "not-a-date")).toEqual([]);
  });

  it("refsInText อ่าน ref จากค่าดิบ แม้ JSON เสีย", () => {
    expect([...refsInText('{"broken": "pcor-file:abc-1", ', "x pcor-file:def-2")]).toEqual(["pcor-file:abc-1", "pcor-file:def-2"]);
  });

  it("ไม่ลบไฟล์ของใบสมัครที่ส่งแล้ว และบันทึก Audit Log 1 รายการต่อรอบ", async () => {
    const submitted = JSON.stringify([application({ status: "under_review" })]);
    const removed: string[] = [];
    const store: AttachmentStorage = {
      name: "memory", put: async () => "", get: async () => new Blob(),
      remove: async (ref) => { removed.push(ref); },
      list: async () => [{ ref: "pcor-file:photo", storedAt: old }, { ref: "pcor-file:q1", storedAt: old }, { ref: "pcor-file:orphan", storedAt: old }],
    };
    const appendEvent = vi.fn();
    expect(await cleanupOrphanAttachments([submitted, "other-key"], appendEvent, now, store)).toEqual(["pcor-file:orphan"]);
    expect(removed).toEqual(["pcor-file:orphan"]);
    expect(appendEvent).toHaveBeenCalledTimes(1);
    expect(appendEvent).toHaveBeenCalledWith(expect.objectContaining({ action: "attachment.orphan_cleanup", before: { refs: ["pcor-file:orphan"] } }));

    removed.length = 0;
    appendEvent.mockClear();
    expect(await cleanupOrphanAttachments([submitted, "pcor-file:orphan"], appendEvent, now, store)).toEqual([]);
    expect(removed).toEqual([]);
    expect(appendEvent).not.toHaveBeenCalled();
  });
});
