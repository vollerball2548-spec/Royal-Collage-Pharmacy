"use client";

import { Badge } from "@/components/ui/badge";
import { registryQueue } from "@/domain/applications/follow-up";
import { paymentLedger } from "@/domain/applications/ledger";
import { ApplicationPaymentLedger } from "@/roles/shared/features/finance/ApplicationPaymentLedger";
import { effectiveMembershipStatus, membershipStatusLabel, type MembershipEvent } from "@/roles/shared/features/membership/model";
import { useApplicationActor, useApplications, useMembership } from "@/roles/shared/forms/use-applications";
import { Panel, SectionTitle, StudentHeader, StudentPage } from "@/roles/member/features/student-portal/StudentUI";

const eventLabel: Readonly<Record<MembershipEvent["type"], string>> = {
  registered_extraordinary: "ขึ้นทะเบียนสมาชิกวิสามัญ",
  renewed: "ต่ออายุสมาชิกวิสามัญ",
  upgraded_ordinary: "เลื่อนเป็นสมาชิกสามัญ",
};
const date = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("th-TH", { dateStyle: "long" }) : "—");

/** สถานะสมาชิกของผู้สมัคร (อ่านอย่างเดียว) — ข้อมูลจาก Membership Registry และใบสมัครของตน */
export default function MemberMembershipPage() {
  const actor = useApplicationActor();
  const { record } = useMembership(actor?.userId);
  const { applications, isReady } = useApplications();
  const mine = applications.filter((application) => application.applicantId === actor?.userId);
  const now = new Date().toISOString();
  const status = record ? effectiveMembershipStatus(record, now) : undefined;
  const pending = registryQueue(mine);
  const membershipPayments = paymentLedger(mine).filter((row) => row.purpose === "membership" || row.purpose === "membership_upgrade");

  return (
    <StudentPage>
      <StudentHeader eyebrow="สมาชิกภาพ" title="สถานะสมาชิก" description="สถานะสมาชิกราชวิทยาลัยฯ ของคุณ การชำระค่าสมาชิก และประวัติการเปลี่ยนสถานะ" />

      <Panel>
        <SectionTitle icon="badge" title="สถานะปัจจุบัน" />
        {!record || !isReady ? <p role="status" className="text-sm text-muted-foreground">กำลังโหลด…</p> : (
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-xs text-muted-foreground">สถานะ</dt><dd className="mt-1"><Badge variant={status === "ordinary" || status === "extraordinary" ? "success" : status === "lapsed" ? "danger" : "outline"}>{membershipStatusLabel[status!]}</Badge></dd></div>
            <div><dt className="text-xs text-muted-foreground">{record.status === "ordinary" ? "เป็นสมาชิกสามัญตั้งแต่" : "เป็นสมาชิกวิสามัญตั้งแต่"}</dt><dd className="mt-1">{date(record.status === "ordinary" ? record.ordinarySince : record.extraordinarySince)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">วันหมดอายุ</dt><dd className="mt-1">{record.status === "ordinary" ? "ไม่มีวันหมดอายุ" : date(record.expiresAt)}</dd></div>
          </dl>
        )}
        {pending.length > 0 ? (
          <ul className="mt-4 space-y-2 text-sm">
            {pending.map((item) => (
              <li key={item.applicationId} className="rounded-xl border border-warning-border bg-warning-soft p-3 text-warning-on-soft">
                {item.target === "ordinary" ? "คำขอเป็นสมาชิกสามัญ" : "คำขอเป็นสมาชิกวิสามัญ"} ({item.reason}) — {item.status === "ready" ? "ชำระแล้ว รอเจ้าหน้าที่ราชวิทยาลัยอนุมัติขึ้นทะเบียน" : item.target === "ordinary" && status !== "extraordinary" ? "ยังไม่เปิดให้ชำระ รอมติราชวิทยาลัย" : "รอชำระค่าสมาชิกที่เมนูใบสมัครของฉัน"}
              </li>
            ))}
          </ul>
        ) : null}
        {/* TODO(business): วิธีต่ออายุสมาชิกวิสามัญ (ผู้สมัครทำเองหรือผ่านเจ้าหน้าที่) ยังรอมติราชวิทยาลัย — หน้านี้จึงไม่มีปุ่มต่ออายุ */}
        {status === "extraordinary" || status === "lapsed" ? <p className="mt-4 text-xs text-muted-foreground">การต่ออายุสมาชิกวิสามัญ: ราชวิทยาลัยยังไม่กำหนดช่องทางในระบบ กรุณาติดต่อเจ้าหน้าที่ราชวิทยาลัยเพื่อสอบถามขั้นตอนเพิ่มเติม</p> : null}
      </Panel>

      <Panel>
        <SectionTitle icon="payments" title="การชำระค่าสมาชิก" />
        <ApplicationPaymentLedger rows={membershipPayments} />
      </Panel>

      <Panel>
        <SectionTitle icon="history" title="ประวัติการเปลี่ยนสถานะ" />
        {!record || record.history.length === 0 ? <p className="text-sm text-muted-foreground">ยังไม่มีประวัติ</p> : (
          <ol className="divide-y divide-border text-sm">
            {[...record.history].reverse().map((event) => (
              <li key={event.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between">
                <span><strong>{eventLabel[event.type]}</strong> · {membershipStatusLabel[event.from]} → {membershipStatusLabel[event.to]}</span>
                <span className="text-xs text-muted-foreground">{date(event.at)} · ชำระ {event.paymentReference}{event.actor !== "system" ? ` · อนุมัติโดย ${event.actor.userName}` : ""}</span>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </StudentPage>
  );
}
