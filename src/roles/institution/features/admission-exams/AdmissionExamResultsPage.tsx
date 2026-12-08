"use client";

import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMockDb } from "@/providers/mock-db-provider";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { EmptyState, LoadingState, WorkspaceHeader } from "@/roles/shared/components/workspace/WorkspacePrimitives";
import type { AdmissionExamDecision } from "@/roles/shared/features/admissions/admission-exam-workflow";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { institutionActor } from "@/roles/institution/features/workspace/institution-workspace-utils";

const decisionLabel: Record<AdmissionExamDecision, string> = {
  passed: "ผ่าน",
  failed: "ไม่ผ่าน",
  absent: "ขาดสอบ",
  withheld: "ระงับผล",
};
const selectClassName = "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * ผลสอบของสถาบัน — ดูอย่างเดียว (แสดงเฉพาะผลที่ประกาศแล้ว)
 * การบันทึก แก้ไข และประกาศผลสอบเป็นงานของเจ้าหน้าที่ราชวิทยาลัยเท่านั้น
 */
export default function AdmissionExamResultsPage() {
  const { session, isReady } = usePortalSession();
  const db = useMockDb();
  const actor = institutionActor(session);
  const institutionId = actor?.organisationId ?? "";
  const rounds = useMemo(() => db.admissionExamRounds.filter((round) => (
    round.institutionId === institutionId &&
    ["closed", "results_draft", "published"].includes(round.status)
  )), [db.admissionExamRounds, institutionId]);
  const [selectedRoundId, setSelectedRoundId] = useState("");
  const selectedRound = rounds.find((round) => round.id === selectedRoundId) ?? rounds[0];

  if (!isReady || !db.isLoaded) {
    return <PageShell size="full"><LoadingState label="กำลังโหลดผลสอบ" /></PageShell>;
  }

  return (
    <PageShell size="full" className="space-y-6">
      <WorkspaceHeader eyebrow="งานรับสมัครของสถาบัน" title="ผลสอบของสถาบัน" description="ดูผลสอบที่ประกาศแล้วของผู้สมัครในสถาบันนี้ — การบันทึกและประกาศผลดำเนินการโดยเจ้าหน้าที่ราชวิทยาลัยเท่านั้น" />
      {rounds.length === 0 || !selectedRound ? (
        <Card><CardContent className="py-8"><EmptyState icon="fact_check" title="ยังไม่มีรอบสอบที่ปิดแล้ว" description="ผลสอบจะแสดงที่นี่เมื่อเจ้าหน้าที่ราชวิทยาลัยประกาศผล" /></CardContent></Card>
      ) : (
        <>
          <Card size="sm">
            <CardContent className="grid gap-4 pt-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
              <label className="grid gap-1.5 text-sm font-medium">เลือกรอบสอบ<select className={selectClassName} value={selectedRound.id} onChange={(event) => setSelectedRoundId(event.target.value)}>{rounds.map((round) => <option key={round.id} value={round.id}>{round.title} · {round.program}</option>)}</select></label>
              <Badge variant={selectedRound.status === "published" ? "success" : "warning"}>{selectedRound.status === "published" ? "ประกาศผลแล้ว" : "รอเจ้าหน้าที่ราชวิทยาลัยประกาศผล"}</Badge>
            </CardContent>
          </Card>
          <div className="space-y-3">
            {selectedRound.candidateAdmissionIds.map((admissionId) => {
              const admission = db.admissions.find((item) => item.id === admissionId);
              const result = db.admissionExamResults.find((item) => item.roundId === selectedRound.id && item.admissionId === admissionId);
              // ร่างผลยังไม่ประกาศ — สถาบันไม่เห็นผลจนกว่าราชวิทยาลัยประกาศ
              const published = result && result.status !== "draft" ? result : undefined;
              return (
                <Card key={admissionId}>
                  <CardHeader className="border-b border-border"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono text-xs text-primary">{admissionId}</p><CardTitle className="mt-1 text-lg">{admission?.name ?? "ผู้สมัคร"}</CardTitle><p className="mt-1 text-sm text-muted-foreground">{admission?.license} · {admission?.program}</p></div><Badge variant={published ? "success" : "secondary"}>{published ? (published.status === "revised" ? "แก้ไขแล้ว" : "ประกาศแล้ว") : "ยังไม่ประกาศ"}</Badge></div></CardHeader>
                  {published?.currentDecision ? <CardContent className="pt-4 text-sm">ผลสอบ: <span className="font-medium">{decisionLabel[published.currentDecision]}</span>{published.score !== undefined ? ` · ${published.score} คะแนน` : ""}</CardContent> : null}
                </Card>
              );
            })}
          </div>
        </>
      )}
    </PageShell>
  );
}
