"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMockDb } from "@/providers/mock-db-provider";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import {
  EmptyState,
  LoadingState,
  MetricCard,
  WorkspaceHeader,
} from "@/roles/shared/components/workspace/WorkspacePrimitives";
import type {
  AdmissionExamMode,
  AdmissionExamRoundStatus,
} from "@/roles/shared/features/admissions/admission-exam-workflow";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { institutionActor } from "@/roles/institution/features/workspace/institution-workspace-utils";

const statusMeta: Record<AdmissionExamRoundStatus, {
  label: string;
  variant: "secondary" | "info" | "warning" | "success" | "danger";
}> = {
  draft: { label: "ฉบับร่าง", variant: "secondary" },
  open: { label: "เปิดรอบสอบแล้ว", variant: "info" },
  closed: { label: "ปิดสอบแล้ว", variant: "warning" },
  results_draft: { label: "กำลังบันทึกผล", variant: "warning" },
  published: { label: "ประกาศผลแล้ว", variant: "success" },
  cancelled: { label: "ยกเลิกแล้ว", variant: "danger" },
};

const modeLabel: Record<AdmissionExamMode, string> = {
  written: "สอบข้อเขียน",
  bedside: "สอบข้างเตียง",
  interview: "สอบสัมภาษณ์",
};

function formatDateTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(date);
}

function formatTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("th-TH", { timeStyle: "short", timeZone: "Asia/Bangkok" }).format(date);
}

/**
 * รอบสอบของสถาบัน — ดูอย่างเดียว
 * ตามมติล่าสุด เจ้าหน้าที่ราชวิทยาลัยเท่านั้นที่สร้าง/เปิด/ปิด/แก้ไขรอบรับสมัครและรอบสอบ (ผ่าน Master Data)
 */
export default function AdmissionExamRoundsPage() {
  const { session, isReady } = usePortalSession();
  const db = useMockDb();
  const actor = institutionActor(session);
  const institutionId = actor?.organisationId ?? "";
  const rounds = db.admissionExamRounds.filter((round) => round.institutionId === institutionId);

  if (!isReady || !db.isLoaded) {
    return <PageShell size="full"><LoadingState label="กำลังโหลดข้อมูลรอบสอบ" /></PageShell>;
  }

  const openCount = rounds.filter((round) => round.status === "open").length;
  const awaitingResults = rounds.filter((round) => round.status === "closed" || round.status === "results_draft").length;

  return (
    <PageShell size="full" className="space-y-6">
      <WorkspaceHeader
        eyebrow="งานรับสมัครของสถาบัน"
        title="รอบสอบของสถาบัน"
        description="ดูกำหนดการและรายชื่อผู้มีสิทธิ์สอบของสถาบันนี้ — การสร้าง เปิด ปิด หรือแก้ไขรอบสอบดำเนินการโดยเจ้าหน้าที่ราชวิทยาลัยเท่านั้น"
      />

      <section aria-label="สรุปรอบสอบ" className="grid gap-3 sm:grid-cols-3">
        <MetricCard size="sm" label="รอบสอบทั้งหมด" value={rounds.length} note="เฉพาะสถาบันนี้" icon="quiz" />
        <MetricCard size="sm" label="กำลังเปิดสอบ" value={openCount} note="แจ้งกำหนดการแล้ว" icon="event_available" emphasis="success" />
        <MetricCard size="sm" label="รอบันทึกผล" value={awaitingResults} note="บันทึกผลโดยเจ้าหน้าที่ราชวิทยาลัย" icon="pending_actions" emphasis={awaitingResults ? "warning" : "default"} />
      </section>

      {rounds.length === 0 ? (
        <Card>
          <CardContent className="py-8">
            <EmptyState icon="event_upcoming" title="ยังไม่มีรอบสอบ" description="รอบสอบที่เจ้าหน้าที่ราชวิทยาลัยเปิดสำหรับสถาบันนี้จะแสดงที่นี่" />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {rounds.map((round) => {
            const meta = statusMeta[round.status];
            const candidates = round.candidateAdmissionIds
              .map((id) => db.admissions.find((admission) => admission.id === id))
              .filter(Boolean);
            return (
              <Card key={round.id}>
                <CardHeader className="gap-3 border-b border-border">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-primary">{round.id}</p>
                      <CardTitle className="mt-1 text-lg">{round.title}</CardTitle>
                      <p className="mt-1 text-sm text-muted-foreground">{round.program}</p>
                    </div>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 pt-5">
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-xs text-muted-foreground">กำหนดสอบ</dt><dd className="mt-1 font-medium">{formatDateTime(round.startsAt)}–{formatTime(round.endsAt)}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">สถานที่</dt><dd className="mt-1 font-medium">{round.venue}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">รูปแบบ</dt><dd className="mt-1">{round.modes.map((mode) => modeLabel[mode]).join(" · ")}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">ผู้มีสิทธิ์สอบ</dt><dd className="mt-1 font-medium">{candidates.length} / {round.capacity} คน</dd></div>
                  </dl>
                  <div className="rounded-xl bg-muted/60 p-3">
                    <p className="text-xs font-medium text-muted-foreground">รายชื่อผู้มีสิทธิ์สอบ</p>
                    <p className="mt-1 text-sm">{candidates.map((candidate) => candidate?.name).join(", ") || "—"}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
