"use client";

import { useCallback } from "react";
import { toast } from "sonner";

import { browserRepositories } from "@/data/applications/repository";
import type { RegistryQueueItem } from "@/domain/applications/follow-up";
import type { Application } from "@/domain/applications/model";
import { approveMembershipRegistration } from "@/domain/applications/workflow";
import { createAuditActorSnapshot, useAuditLog } from "@/roles/shared/features/audit";
import { effectiveMembershipStatus, membershipStatusLabel } from "@/roles/shared/features/membership/model";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";

import { useApplicationActor } from "./use-applications";

/**
 * อนุมัติขึ้นทะเบียนสมาชิก (ใช้ร่วมกันระหว่างหน้า "ผลสอบและหนังสืออนุมัติ" และ "ทะเบียนสมาชิก")
 * ตรวจสิทธิ์/การชำระใน domain → Audit Log → ทะเบียนสมาชิก → ใบสมัคร
 */
export function useMembershipRegistration(applications: readonly Application[], save: (application: Application) => Promise<boolean>, onDone?: () => void) {
  const actor = useApplicationActor();
  const { session } = usePortalSession();
  const { appendEvent } = useAuditLog();

  return useCallback(async (item: RegistryQueueItem) => {
    const application = applications.find((entry) => entry.id === item.applicationId);
    if (!application || !actor || !session) return;
    const label = item.target === "ordinary" ? "อนุมัติขึ้นทะเบียนสมาชิกสามัญ" : "อนุมัติขึ้นทะเบียนสมาชิกวิสามัญ";
    try {
      const now = new Date().toISOString();
      const repository = browserRepositories().membership;
      const member = await repository.get(application.applicantId);
      const result = approveMembershipRegistration(application, member, item.target, actor, now);
      const event = appendEvent({
        actor: createAuditActorSnapshot(session),
        action: "membership.register",
        resource: { type: "membership", id: application.applicantId, label: application.applicantName, organisationId: session.organisation.id },
        before: { membershipStatus: effectiveMembershipStatus(member, now), applicationStatus: application.status },
        after: { membershipStatus: effectiveMembershipStatus(result.member, now), applicationStatus: result.application.status },
        reason: label,
        evidenceReference: `application:${application.id}`,
        occurredAt: now,
      });
      if (!event) throw new Error("บันทึก Audit Log ไม่สำเร็จ จึงยังไม่ขึ้นทะเบียน");
      await repository.save(result.member);
      if (!(await save(result.application))) throw new Error("ขึ้นทะเบียนสมาชิกแล้ว แต่บันทึกสถานะใบสมัครไม่สำเร็จ — กรุณาลองอีกครั้ง");
      toast.success(`${label}แล้ว · ${membershipStatusLabel[effectiveMembershipStatus(result.member, now)]}`);
      onDone?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ดำเนินการไม่สำเร็จ");
    }
  }, [actor, appendEvent, applications, onDone, save, session]);
}
