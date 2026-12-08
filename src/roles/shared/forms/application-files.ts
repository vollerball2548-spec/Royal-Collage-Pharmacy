import { attachmentStorage, type AttachmentStorage } from "@/data/attachments/attachment-store";
import { canRemoveApplicationFiles, orphanFileRefs, refsInText, removedFileRefs, withoutFiles } from "@/domain/applications/attachments";
import type { Application, ApplicationActor } from "@/domain/applications/model";
import { cancel } from "@/domain/applications/workflow";
import type { AuditActorSnapshot, AuditEventInput } from "@/roles/shared/features/audit";
import { ORGANISATIONS } from "@/roles/shared/features/roles/access-model";

/**
 * หลังบันทึกร่างสำเร็จ: ลบไฟล์จริงที่ผู้สมัครนำออกจากใบสมัคร (ตรวจสิทธิ์ + บันทึก Audit Log ทีละไฟล์)
 * ใบที่ส่งแล้วไม่ลบไฟล์เดิม เพื่อเก็บหลักฐานให้ตรวจย้อนหลัง
 */
export async function releaseRemovedFiles(
  actor: ApplicationActor,
  auditActor: AuditActorSnapshot,
  before: Application,
  after: Application,
  appendEvent: (event: AuditEventInput) => unknown,
  storage: AttachmentStorage = attachmentStorage,
) {
  if (!canRemoveApplicationFiles(actor, before)) return [];
  const refs = removedFileRefs(before, after);
  for (const ref of refs) {
    appendEvent({
      actor: auditActor,
      action: "attachment.delete",
      resource: { type: "application_attachment", id: ref, label: `ไฟล์แนบใบสมัคร ${before.id}` },
      before: { applicationId: before.id, status: before.status },
      after: { removed: true },
    });
    await storage.remove(ref).catch(() => undefined);
  }
  return refs;
}

/**
 * ยกเลิกใบสมัคร — ถ้าเป็นฉบับร่าง (ยังไม่ส่ง) ลบข้อมูลไฟล์ออกด้วย แล้ว releaseRemovedFiles จะลบไฟล์จริง
 * ใบที่ส่งแล้ว (รอชำระ) ยกเลิกได้แต่คงไฟล์ไว้เป็นหลักฐาน
 */
export function cancelApplication(application: Application, actor: ApplicationActor, at = new Date().toISOString()) {
  const cancelled = cancel(application, actor, at);
  return application.status === "draft" ? withoutFiles(cancelled) : cancelled;
}

const SYSTEM_AUDIT_ACTOR: AuditActorSnapshot = {
  userId: "system:attachment-cleanup",
  userName: "ระบบล้างไฟล์ที่ไม่มีใบสมัครอ้างถึง",
  role: "system_actor",
  organisation: ORGANISATIONS.system,
  resourceScopes: [],
};

/**
 * ล้างไฟล์ orphan เก่า (ไม่มีข้อมูลใดใน localStorage อ้างถึง และเก็บไว้นานกว่าเกณฑ์) — บันทึก Audit Log 1 รายการต่อรอบ
 * ไฟล์ของใบสมัครที่ส่งแล้วถูกอ้างถึงเสมอ จึงไม่ถูกลบ
 */
export async function cleanupOrphanAttachments(
  storedTexts: readonly string[],
  appendEvent: (event: AuditEventInput) => unknown,
  now = new Date().toISOString(),
  storage: AttachmentStorage = attachmentStorage,
) {
  const orphans = orphanFileRefs(await storage.list(), refsInText(...storedTexts), now);
  if (orphans.length === 0) return [];
  appendEvent({
    actor: SYSTEM_AUDIT_ACTOR,
    action: "attachment.orphan_cleanup",
    resource: { type: "application_attachment", id: "orphans", label: `ไฟล์ที่ไม่มีใบสมัครอ้างถึง ${orphans.length} ไฟล์` },
    before: { refs: orphans },
    after: { removed: true },
    occurredAt: now,
  });
  for (const ref of orphans) await storage.remove(ref).catch(() => undefined);
  return orphans;
}
