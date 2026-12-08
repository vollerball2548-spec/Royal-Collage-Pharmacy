"use client";

import { useState } from "react";

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { GRADE_REPORT_TERM_LABELS, type GradeReport, type GradeReportStatus } from "@/domain/grade-reports";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { EmptyState, ErrorState, ForbiddenState, LoadingState, WorkspaceHeader } from "@/roles/shared/components/workspace/WorkspacePrimitives";

import { GradeReportForm } from "./GradeReportForm";
import { useGradeReports } from "./use-grade-reports";

const statusLabels: Record<GradeReportStatus, string> = {
  submitted: "รอประธานวิทยาลัยรับรอง",
  staff_certified: "รอประธานวิทยาลัยรับรอง",
  president_certified: "รอราชวิทยาลัยอนุมัติและประกาศ",
  published: "เผยแพร่แล้ว",
};

const descriptions = {
  institution: "บันทึกหรือนำเข้าผลการฝึกอบรม (S, U, IP, GP, F) แยกภาคการศึกษา แล้วส่งให้ประธานวิทยาลัยรับรอง",
  president: "ตรวจสอบและรับรองรายงานผลการศึกษาที่สถาบันฝึกอบรมส่งมา เพื่อส่งต่อให้ราชวิทยาลัย",
  staff: "ตรวจสอบรายงานที่ประธานวิทยาลัยรับรองแล้ว อนุมัติและประกาศรับรองรายชื่อผู้ผ่านการฝึกอบรม",
} as const;

const dateFormatter = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });

export function GradeReportsPage({ mode }: { mode: keyof typeof descriptions }) {
  const { reports, isReady, error, access, createReport, certifyByPresident, publishReport } = useGradeReports();
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean }>();

  const allowed = mode === "institution"
    ? access.canViewInstitutionReports
    : mode === "president"
      ? access.canPresidentCertify
      : access.canPublish;

  if (!isReady) return <LoadingState label="กำลังโหลดรายงานผลการเรียน" />;
  if (!allowed) {
    return <ForbiddenState description="บัญชีนี้ไม่มีสิทธิ์ดำเนินการรายงานผลการเรียนในหน้านี้" />;
  }

  const action = mode === "president"
    ? { statuses: ["submitted", "staff_certified"], label: "รับรองรายงานผล", run: certifyByPresident }
    : mode === "staff"
      ? { statuses: ["president_certified"], label: "อนุมัติและเผยแพร่", run: publishReport }
      : null;
  const selected = reports.find((report) => report.id === selectedId)
    ?? reports.find((report) => action?.statuses.includes(report.status))
    ?? reports[0];
  const canCreate = mode === "institution" && access.canSubmit;

  async function advance(report: GradeReport) {
    if (!action || pending) return;
    setPending(true);
    setFeedback(undefined);
    try {
      await action.run(report.id);
      setSelectedId(report.id);
      setFeedback({
        message: mode === "staff"
          ? "อนุมัติและประกาศรายชื่อผู้ผ่านการฝึกอบรมแล้ว"
          : "รับรองรายงานผลและส่งต่อให้ราชวิทยาลัยแล้ว",
      });
    } catch (problem) {
      setFeedback({ message: problem instanceof Error ? problem.message : "ดำเนินการไม่สำเร็จ", error: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <PageShell size="wide" bottom="roomy" className="space-y-5">
      <WorkspaceHeader eyebrow="งานฝึกอบรม" title="รายงานผลการเรียน" description={descriptions[mode]} />
      {error && <ErrorState message={error} />}
      {feedback && (
        <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-danger" : "text-sm text-success"}>
          {feedback.message}
        </p>
      )}
      {canCreate && !showForm && !error && (
        <Button type="button" onClick={() => { setFeedback(undefined); setShowForm(true); }}>
          สร้างรายงานผลการเรียน
        </Button>
      )}
      {canCreate && showForm && (
        <GradeReportForm
          onCancel={() => setShowForm(false)}
          onSubmit={async (input) => {
            const report = await createReport(input);
            setSelectedId(report.id);
            setShowForm(false);
            setFeedback({ message: "ส่งรายงานให้ประธานวิทยาลัยรับรองแล้ว" });
          }}
        />
      )}
      {!error && (selected ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <section aria-label="รายการรายงาน" className="min-w-0 rounded-2xl border border-border bg-card">
            <h2 className="border-b border-border px-4 py-3 font-semibold">รายการรายงาน</h2>
            <ul className="divide-y divide-border">
              {reports.map((report) => (
                <li key={report.id}>
                  <button
                    type="button"
                    aria-pressed={selected.id === report.id}
                    disabled={pending}
                    onClick={() => { setSelectedId(report.id); setFeedback(undefined); }}
                    className="flex w-full flex-col items-start gap-1 break-all p-4 text-left hover:bg-surface-container-low aria-pressed:bg-brand-soft/40"
                  >
                    <span className="font-medium">{report.title}</span>
                    <span className="text-xs text-muted-foreground">{report.institutionName} · ภาคเรียนที่ {report.term}/{report.academicYear}</span>
                    <ReportStatus status={report.status} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="รายละเอียดรายงาน" className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-5">
            <div className="space-y-1">
              <ReportStatus status={selected.status} />
              <h2 className="break-words text-lg font-semibold">{selected.title}</h2>
              <p className="text-sm text-muted-foreground">{selected.institutionName} · {selected.collegeName}</p>
              <p className="text-sm text-muted-foreground">
                ภาคเรียนที่ {selected.term} ปีการศึกษา {selected.academicYear} ({GRADE_REPORT_TERM_LABELS[selected.term]})
              </p>
            </div>
            <Table>
              <caption className="sr-only">ผลการเรียนของผู้เข้าอบรม</caption>
              <TableHeader>
                <TableRow><TableHead>รหัสผู้เรียน</TableHead><TableHead>ชื่อผู้เข้าอบรม</TableHead><TableHead>เกรด</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {selected.rows.map((row) => (
                  <TableRow key={row.studentId}><TableCell>{row.studentId}</TableCell><TableCell>{row.studentName}</TableCell><TableCell>{row.grade}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
            <ol aria-label="ประวัติการดำเนินการ" className="space-y-1 text-sm text-muted-foreground">
              {([
                ["ส่งรายงาน", selected.submitted],
                ["เจ้าหน้าที่วิทยาลัยยืนยัน (ข้อมูลเดิม)", selected.staffCertification],
                ["ประธานวิทยาลัยรับรอง", selected.presidentCertification],
                ["ราชวิทยาลัยอนุมัติและเผยแพร่", selected.publication],
              ] as const).map(([label, record]) => record && (
                <li key={label}><span className="font-medium text-foreground">{label}</span> · {record.userName} · <time dateTime={record.at}>{dateFormatter.format(new Date(record.at))}</time></li>
              ))}
            </ol>
            {action && selected.status === action.statuses[0] && (
              action.statuses[0] === "president_certified" ? (
                <AlertDialog>
                  <AlertDialogTrigger asChild><Button type="button" disabled={pending}>{action.label}</Button></AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>ยืนยันการอนุมัติและเผยแพร่</AlertDialogTitle>
                      <AlertDialogDescription>เมื่อยืนยันแล้ว ระบบจะเผยแพร่เฉพาะรายชื่อผู้ได้เกรด S ในหน้าประกาศสาธารณะ และรายงานจะไม่สามารถเปลี่ยนแปลงได้</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel asChild><Button type="button" variant="outline">ยกเลิก</Button></AlertDialogCancel>
                      <AlertDialogAction asChild><Button type="button" onClick={() => void advance(selected)}>ยืนยันการเผยแพร่</Button></AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              ) : <Button type="button" disabled={pending} onClick={() => void advance(selected)}>{action.label}</Button>
            )}
            {action && action.statuses[1] && selected.status === action.statuses[1] && (
              <Button type="button" disabled={pending} onClick={() => void advance(selected)}>{action.label}</Button>
            )}
          </section>
        </div>
      ) : !showForm && <EmptyState title="ยังไม่มีรายงานผลการเรียน" description="รายงานที่อยู่ในขอบเขตของคุณจะแสดงในหน้านี้" />)}
    </PageShell>
  );
}

function ReportStatus({ status }: { status: GradeReportStatus }) {
  return <Badge variant={status === "published" ? "success" : "outline"}>{statusLabels[status]}</Badge>;
}
