"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { browserRepositories } from "@/data/applications/repository";
import { registryQueue } from "@/domain/applications/follow-up";
import { paymentLedger } from "@/domain/applications/ledger";
import { registrationPaid } from "@/domain/applications/workflow";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { EmptyState, ForbiddenState, LoadingState, WorkspaceHeader } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { useAuditLog } from "@/roles/shared/features/audit";
import { ApplicationPaymentLedger } from "@/roles/shared/features/finance/ApplicationPaymentLedger";
import { effectiveMembershipStatus, membershipStatusLabel, type MembershipRecord } from "@/roles/shared/features/membership/model";
import { useApplicationActor, useApplications } from "@/roles/shared/forms/use-applications";
import { useMembershipRegistration } from "@/roles/shared/forms/use-membership-registration";

const date = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("th-TH", { dateStyle: "medium" }) : "—");

/** ทะเบียนสมาชิก (เจ้าหน้าที่ราชวิทยาลัย): คิวขึ้นทะเบียน สามัญ/วิสามัญ ทะเบียนทั้งหมด และ Audit Log */
export default function StaffMemberRegistryPage() {
  const actor = useApplicationActor();
  const { applications, isReady, save } = useApplications();
  const { events } = useAuditLog();
  const [members, setMembers] = useState<MembershipRecord[] | null>(null);
  const reloadMembers = useCallback(() => { void browserRepositories().membership.list().then(setMembers); }, []);
  const approve = useMembershipRegistration(applications, save, reloadMembers);

  useEffect(() => { reloadMembers(); }, [reloadMembers]);

  if (!isReady || members === null) return <PageShell className="py-10"><LoadingState label="กำลังโหลดทะเบียนสมาชิก" /></PageShell>;
  if (actor?.role !== "royal_college_staff") return <PageShell className="py-10"><ForbiddenState description="ทะเบียนสมาชิกและการอนุมัติขึ้นทะเบียนเป็นงานของเจ้าหน้าที่ราชวิทยาลัยเท่านั้น" /></PageShell>;

  const now = new Date().toISOString();
  const queue = registryQueue(applications);
  const nameOf = (memberId: string) => applications.find((application) => application.applicantId === memberId)?.applicantName ?? memberId;
  const registered = members.filter((member) => member.history.length > 0);
  const registryEvents = events.filter((event) => event.action === "membership.register").slice(0, 20);

  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <WorkspaceHeader eyebrow="ทะเบียนสมาชิก" title="ทะเบียนสมาชิก" description="คิวขึ้นทะเบียนสมาชิกสามัญ/วิสามัญจากใบสมัคร ทะเบียนสมาชิกทั้งหมด และประวัติการอนุมัติ" />

      <section aria-label="คิวขึ้นทะเบียนสมาชิก" className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 font-semibold">คิวขึ้นทะเบียน ({queue.length})</h2>
        {queue.length === 0 ? <EmptyState title="ไม่มีคิวรอขึ้นทะเบียน" description="ผู้ที่ชำระค่าสมาชิกจากใบสมัครแล้วจะแสดงที่นี่" /> : (
          <ul className="divide-y divide-border text-sm">
            {queue.map((item) => {
              const application = applications.find((entry) => entry.id === item.applicationId)!;
              const payment = registrationPaid(application, item.target);
              return (
                <li key={item.applicationId} className="flex flex-col gap-2 py-3 lg:flex-row lg:items-center lg:justify-between">
                  <span>
                    <strong>{item.applicantName}</strong> · เลข ภ. {item.licenseNumber}
                    <span className="block text-xs text-muted-foreground">
                      <Link href={`/staff/exam-results`} className="font-mono text-primary underline">{item.applicationId}</Link> · {item.reason}
                      {payment ? ` · ชำระ ${payment.amount.toLocaleString("th-TH")} บาท (${payment.reference})` : ""}
                      {application.councilApproval ? ` · ประกาศสภาฯ ${application.councilApproval.announcementNo}` : ""}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand">{item.target === "ordinary" ? "สมาชิกสามัญ" : "สมาชิกวิสามัญ"}</Badge>
                    <Badge variant={item.status === "ready" ? "success" : "warning"}>{item.status === "ready" ? "ชำระแล้ว พร้อมขึ้นทะเบียน" : "รอผู้สมัครชำระค่าสมาชิก"}</Badge>
                    <Button size="sm" disabled={item.status !== "ready"} onClick={() => void approve(item)}>
                      {item.target === "ordinary" ? "อนุมัติขึ้นทะเบียนสมาชิกสามัญ" : "อนุมัติขึ้นทะเบียนสมาชิกวิสามัญ"}
                    </Button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-label="ทะเบียนสมาชิกทั้งหมด" className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 font-semibold">ทะเบียนสมาชิก ({registered.length})</h2>
        {registered.length === 0 ? <EmptyState title="ยังไม่มีสมาชิกในทะเบียน" description="สมาชิกที่อนุมัติขึ้นทะเบียนแล้วจะแสดงที่นี่" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <caption className="sr-only">ทะเบียนสมาชิก</caption>
              <thead className="text-left text-xs text-muted-foreground"><tr><th scope="col" className="p-2">สมาชิก</th><th scope="col" className="p-2">สถานะ</th><th scope="col" className="p-2">ตั้งแต่</th><th scope="col" className="p-2">หมดอายุ</th><th scope="col" className="p-2">รายการล่าสุด</th></tr></thead>
              <tbody className="divide-y divide-border">
                {registered.map((member) => {
                  const status = effectiveMembershipStatus(member, now);
                  const last = member.history.at(-1)!;
                  return (
                    <tr key={member.memberId}>
                      <td className="p-2">{nameOf(member.memberId)}</td>
                      <td className="p-2"><Badge variant={status === "lapsed" ? "danger" : "success"}>{membershipStatusLabel[status]}</Badge></td>
                      <td className="p-2">{date(member.status === "ordinary" ? member.ordinarySince : member.extraordinarySince)}</td>
                      <td className="p-2">{member.status === "ordinary" ? "—" : date(member.expiresAt)}</td>
                      <td className="p-2 text-xs text-muted-foreground">{date(last.at)} · ชำระ {last.paymentReference}{last.actor !== "system" ? ` · โดย ${last.actor.userName}` : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-label="การชำระค่าสมาชิก" className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 font-semibold">การชำระค่าสมาชิก</h2>
        <ApplicationPaymentLedger showApplicant rows={paymentLedger(applications).filter((row) => row.purpose === "membership" || row.purpose === "membership_upgrade")} />
      </section>

      <section aria-label="Audit Log การขึ้นทะเบียน" className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 font-semibold">Audit Log การขึ้นทะเบียน (ล่าสุด 20 รายการ)</h2>
        {registryEvents.length === 0 ? <p className="text-sm text-muted-foreground">ยังไม่มีรายการ</p> : (
          <ul className="divide-y divide-border text-sm">
            {registryEvents.map((event) => (
              <li key={event.id} className="py-2">{event.reason} · {event.resource.label} <span className="text-xs text-muted-foreground">· {event.actor.userName} · {new Date(event.occurredAt).toLocaleString("th-TH")} · {event.evidenceReference}</span></li>
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  );
}
