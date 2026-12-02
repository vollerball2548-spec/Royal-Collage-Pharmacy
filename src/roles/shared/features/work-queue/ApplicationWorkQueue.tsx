"use client";

import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { inStaffScope } from "@/domain/applications/attachments";
import { applicationKindLabel, type Application } from "@/domain/applications/model";
import { countByTask, workQueue, workTaskMeta, type WorkTask } from "@/domain/applications/work-queue";
import { EmptyState } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import { ApplicationStatusBadge } from "@/roles/shared/forms/ApplicationParts";
import { useApplicationActor, useApplications } from "@/roles/shared/forms/use-applications";
import type { ApplicationActor } from "@/domain/applications/model";

/** ใบสมัครในขอบเขตองค์กรของผู้ใช้ (ราชวิทยาลัย = ทุกใบ; วิทยาลัย/สถาบัน = เฉพาะของตน) */
export function scopedApplications(applications: readonly Application[], actor: ApplicationActor | null) {
  return actor ? applications.filter((application) => inStaffScope(application, actor.role, actor.organisationId)) : [];
}

/**
 * คิวงานใบสมัคร (อ่านอย่างเดียว): สรุปจำนวน + รายการ — การกระทำจริงทำในหน้าตรวจใบสมัคร (reviewHref) ซึ่งตรวจสิทธิ์ด้วย canActOn
 */
export function ApplicationWorkQueue({ applications, tasks, reviewHref }: { applications: readonly Application[]; tasks: readonly WorkTask[]; reviewHref: string }) {
  const items = workQueue(applications, tasks);
  const counts = countByTask(items);
  return (
    <div className="space-y-4">
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tasks.map((task) => (
          <div key={task} className="rounded-xl border border-border bg-card p-4">
            <dt className="text-xs text-muted-foreground">{workTaskMeta[task].label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{counts[task]}</dd>
          </div>
        ))}
      </dl>
      {items.length === 0 ? <EmptyState title="ไม่มีงานค้าง" description="ใบสมัครในขอบเขตของคุณที่ต้องดำเนินการจะแสดงที่นี่" /> : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {items.map(({ task, application }) => (
            <li key={application.id} className="flex flex-col gap-2 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span className="min-w-0">
                <span className="block font-mono text-xs text-primary">{application.id}</span>
                <span className="font-medium">{application.applicantName}</span> · {application.offeringTitle}
                <span className="block text-xs text-muted-foreground">{applicationKindLabel[application.kind]}{application.institutionName ? ` · ${application.institutionName}` : ""}</span>
              </span>
              <span className="flex flex-wrap items-center gap-2">
                <Badge variant={workTaskMeta[task].owner === "applicant" ? "outline" : "info"}>{workTaskMeta[task].label}</Badge>
                <ApplicationStatusBadge status={application.status} />
                {workTaskMeta[task].owner === "staff" ? <Link href={reviewHref} className="text-xs text-primary underline">ไปที่หน้าตรวจ</Link> : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** คิวงานของผู้ใช้ปัจจุบัน โหลดใบสมัครเองและกรองตามขอบเขตองค์กร */
export function ScopedWorkQueue({ tasks, reviewHref }: { tasks: readonly WorkTask[]; reviewHref: string }) {
  const actor = useApplicationActor();
  const { applications, isReady } = useApplications();
  if (!isReady) return <p role="status" className="text-sm text-muted-foreground">กำลังโหลด…</p>;
  return <ApplicationWorkQueue applications={scopedApplications(applications, actor)} tasks={tasks} reviewHref={reviewHref} />;
}
