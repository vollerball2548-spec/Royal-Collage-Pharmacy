"use client";

import { useState } from "react";
import Link from "next/link";
import { SegmentedFilterButton, SegmentedFilterGroup } from "@/components/ui/segmented-filter";
import { REVISION_REQUIRED, type Application, type ApplicationStatus } from "@/domain/applications/model";
import { ApplicationStatusBadge } from "@/roles/shared/forms/ApplicationParts";
import { useApplicationActor, useApplications } from "@/roles/shared/forms/use-applications";
import { Icon, NavButton, Panel, StudentHeader, StudentPage } from "./StudentUI";

/** หมวดใบสมัครตามหลักสูตรในสไลด์ (เรียงตามลำดับการ์ดหน้าสมัคร) */
export const APPLICATION_GROUPS = [
  { id: "short", icon: "schedule", title: "หลักสูตรระยะสั้น (4 เดือน)", description: "CPE / Credit Bank" },
  { id: "diploma", icon: "verified", title: "หลักสูตรชั้นสูง (1 ปี)", description: "สมัครสอบคัดเลือก" },
  { id: "board", icon: "school", title: "หลักสูตรวุฒิบัตรฯ (4 ปี)", description: "Residency Program — สมัครสอบคัดเลือก" },
  { id: "approval", icon: "military_tech", title: "สอบเพื่อขอหนังสืออนุมัติ", description: "สอบเพื่อขอหนังสืออนุมัติแสดงความรู้ความชำนาญ" },
] as const;

export function applicationGroupOf(application: Pick<Application, "kind" | "offeringId">): (typeof APPLICATION_GROUPS)[number]["id"] {
  if (application.kind === "study") return "short";
  if (application.kind === "approval_exam") return "approval";
  return application.offeringId.startsWith("advanced:") ? "diploma" : "board";
}

/** หมวดสถานะสำหรับกรองในแต่ละหลักสูตร */
export const STATUS_FILTERS: readonly { id: string; label: string; statuses: readonly ApplicationStatus[] }[] = [
  { id: "draft", label: "ฉบับร่าง", statuses: ["draft"] },
  { id: "action", label: "ต้องดำเนินการ", statuses: ["awaiting_payment", REVISION_REQUIRED, "awaiting_tuition", "membership_pending"] },
  { id: "review", label: "รอตรวจสอบ / รอผล", statuses: ["payment_review", "under_review", "awaiting_president", "president_approved", "eligible", "passed"] },
  { id: "active", label: "กำลังฝึกอบรม / สำเร็จ", statuses: ["enrolled", "completed", "approval_issued"] },
  { id: "closed", label: "ไม่ผ่าน / ยกเลิก", statuses: ["rejected", "failed", "approval_denied", "cancelled"] },
];

type Group = (typeof APPLICATION_GROUPS)[number];

function ApplicationGroupPanel({ group, items }: { group: Group; items: readonly Application[] }) {
  const [filter, setFilter] = useState("all");
  const counts = Object.fromEntries(STATUS_FILTERS.map((item) => [item.id, items.filter((application) => item.statuses.includes(application.status)).length]));
  const selected = STATUS_FILTERS.find((item) => item.id === filter);
  const shown = selected ? items.filter((application) => selected.statuses.includes(application.status)) : items;
  return (
    <Panel>
      <section aria-labelledby={`app-group-${group.id}`}>
        <div className="mb-3 flex items-center gap-3 border-b-2 border-brand pb-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-on-soft"><Icon name={group.icon} /></span>
          <div className="min-w-0 flex-1">
            <h2 id={`app-group-${group.id}`} className="font-semibold text-brand">{group.title}</h2>
            <p className="text-xs text-muted-foreground">{group.description}</p>
          </div>
          <span className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-brand-foreground">{items.length} ใบ</span>
        </div>
        <SegmentedFilterGroup aria-label={`กรองสถานะ ${group.title}`} className="mb-2 flex-wrap">
          <SegmentedFilterButton active={filter === "all"} onClick={() => setFilter("all")}>ทั้งหมด ({items.length})</SegmentedFilterButton>
          {STATUS_FILTERS.map((item) => (
            <SegmentedFilterButton key={item.id} active={filter === item.id} disabled={counts[item.id] === 0} onClick={() => setFilter(item.id)}>
              {item.label} ({counts[item.id]})
            </SegmentedFilterButton>
          ))}
        </SegmentedFilterGroup>
        <ul className="divide-y divide-border">
          {shown.map((application) => (
            <li key={application.id}>
              <Link href={`/member/applications/${application.id}`} className="flex flex-col gap-2 rounded-lg py-4 hover:bg-surface-container-low sm:flex-row sm:items-center sm:justify-between sm:px-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-primary">{application.id}</p>
                  <p className="font-medium">{application.offeringTitle}</p>
                  <p className="text-xs text-muted-foreground">{[application.kind === "study" ? (application.subject ? "Credit Bank" : "CPE") : null, application.subject?.titleTh, application.institutionName].filter(Boolean).join(" · ") || "—"}</p>
                  {application.status === REVISION_REQUIRED ? <p className="mt-1 text-sm font-medium text-primary">เปิดใบสมัครเพื่อดูหมายเหตุและส่งเอกสารแก้ไข</p> : null}
                </div>
                <ApplicationStatusBadge status={application.status} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Panel>
  );
}

export default function MyApplicationsPage() {
  const actor = useApplicationActor();
  const { applications, isReady } = useApplications();
  // ล่าสุดก่อน: เรียงตามเวลาที่มีการเปลี่ยนแปลงล่าสุด
  const mine = applications.filter((item) => item.applicantId === actor?.userId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const latest = mine[0];
  return (
    <StudentPage>
      <StudentHeader
        eyebrow="ใบสมัครของฉัน"
        title="ใบสมัครของฉัน"
        description="ร่างที่บันทึกไว้ สถานะการตรวจ การชำระเงิน และผลสอบของทุกใบสมัคร"
        action={<NavButton href="/member/apply"><Icon name="add" className="text-base" /> สมัครใหม่</NavButton>}
      />
      {!isReady ? <Panel><p role="status" className="text-sm text-muted-foreground">กำลังโหลด…</p></Panel> : mine.length === 0 ? (
        <Panel><p className="text-sm text-muted-foreground">ยังไม่มีใบสมัคร เริ่มจากปุ่ม &quot;สมัครใหม่&quot;</p></Panel>
      ) : (
        <>
          {latest ? (
            <Panel>
              <section aria-labelledby="latest-application" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 id="latest-application" className="text-xs font-semibold text-muted-foreground">ใบสมัครล่าสุด</h2>
                  <p className="font-mono text-xs text-primary">{latest.id}</p>
                  <p className="font-medium">{latest.offeringTitle}</p>
                  <p className="text-xs text-muted-foreground">อัปเดตล่าสุด {new Date(latest.updatedAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                <div className="flex items-center gap-3">
                  <ApplicationStatusBadge status={latest.status} />
                  <NavButton href={`/member/applications/${latest.id}`}><Icon name="visibility" className="text-base" /> ดูใบสมัครล่าสุด</NavButton>
                </div>
              </section>
            </Panel>
          ) : null}
          {APPLICATION_GROUPS.map((group) => {
            const items = mine.filter((item) => applicationGroupOf(item) === group.id);
            return items.length === 0 ? null : <ApplicationGroupPanel key={group.id} group={group} items={items} />;
          })}
        </>
      )}
    </StudentPage>
  );
}
