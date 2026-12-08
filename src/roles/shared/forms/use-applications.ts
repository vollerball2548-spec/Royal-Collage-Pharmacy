"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { browserRepositories, REPOSITORY_EVENT } from "@/data/applications/repository";
import type { Application, ApplicationActor } from "@/domain/applications/model";
import { hasActiveMembership, type MembershipRecord } from "@/roles/shared/features/membership/model";
import type { PortalSession } from "@/roles/shared/features/roles/mock-login";
import type { RoleAssignment } from "@/roles/shared/features/roles/role-assignment";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { appendAuditEvent } from "@/roles/shared/features/audit/audit-store";

import { cleanupOrphanAttachments } from "./application-files";

const APPLICATION_ROLES = ["student", "institution_admin", "president", "royal_college_staff"] as const;

export function applicationActorFor(session: PortalSession | null, presidentTerm?: RoleAssignment | null): ApplicationActor | null {
  if (!session || !APPLICATION_ROLES.some((role) => role === session.role)) return null;
  if (session.role === "president" && !presidentTerm) return null;
  return {
    userId: session.userId,
    userName: session.displayName,
    role: session.role,
    organisationId: session.organisation.id,
    ...(presidentTerm ? { presidentTerm } : {}),
  };
}

export function useApplicationActor(presidentTerm?: RoleAssignment | null): ApplicationActor | null {
  const { session } = usePortalSession();
  return useMemo(() => applicationActorFor(session, presidentTerm), [session, presidentTerm]);
}

let orphanCleanupStarted = false;

/** ล้างไฟล์แนบที่ไม่มีข้อมูลใดอ้างถึง ครั้งเดียวต่อการโหลดหน้า — ล้มเหลวก็ไม่กระทบการใช้งาน */
function cleanupOrphansOnce() {
  if (orphanCleanupStarted || typeof indexedDB === "undefined") return;
  orphanCleanupStarted = true;
  try {
    // ใช้ค่าดิบทุก key: ref ที่ปรากฏที่ใดก็ตามถือว่ายังถูกอ้างถึง
    const texts = Object.keys(window.localStorage).map((key) => window.localStorage.getItem(key) ?? "");
    void cleanupOrphanAttachments(texts, appendAuditEvent).catch(() => undefined);
  } catch {
    // อ่าน localStorage ไม่ได้ = ไม่รู้ว่าไฟล์ใดถูกอ้างถึง จึงไม่ลบอะไร
  }
}

/** โหลด/บันทึกใบสมัครผ่าน repository (ตอนนี้คือ localStorage) */
export function useApplications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setApplications(await browserRepositories().applications.list());
      setError("");
      cleanupOrphansOnce();
    } catch {
      setError("อ่านข้อมูลใบสมัครไม่สำเร็จ");
    } finally {
      setIsReady(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
    const handler = () => { void reload(); };
    window.addEventListener(REPOSITORY_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(REPOSITORY_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, [reload]);

  /** คืน false ถ้าบันทึกไม่สำเร็จ เพื่อไม่ให้หน้าจอแสดงเหมือนสำเร็จ */
  const save = useCallback(async (application: Application) => {
    try {
      await browserRepositories().applications.save(application);
      return true;
    } catch {
      setError("บันทึกใบสมัครไม่สำเร็จ");
      return false;
    }
  }, []);

  const update = useCallback(async (expected: Application, transition: (current: Application) => Application) => {
    return browserRepositories().applications.update(expected, transition);
  }, []);

  return { applications, isReady, error, save, update };
}

export function useMembership(memberId: string | undefined) {
  const [record, setRecord] = useState<MembershipRecord | null>(null);

  useEffect(() => {
    if (!memberId) return;
    let active = true;
    void browserRepositories().membership.get(memberId).then((value) => { if (active) setRecord(value); });
    return () => { active = false; };
  }, [memberId]);

  const save = useCallback(async (next: MembershipRecord) => {
    await browserRepositories().membership.save(next);
    setRecord(next);
  }, []);

  return { record, isActive: record ? hasActiveMembership(record, new Date().toISOString()) : false, save };
}
