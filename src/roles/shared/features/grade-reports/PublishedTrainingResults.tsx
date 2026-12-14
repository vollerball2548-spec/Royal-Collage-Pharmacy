"use client";

import { Button } from "@/components/ui/button";
import { GRADE_REPORT_TERM_LABELS, type GradeReportAnnouncement } from "@/domain/grade-reports";
import { ErrorState, LoadingState } from "@/roles/shared/components/workspace/WorkspacePrimitives";

import { trainingResultsCsv } from "./grade-csv";
import { usePublicGradeAnnouncements } from "./use-grade-reports";

const dateFormatter = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" });

function downloadAnnouncement(announcement: GradeReportAnnouncement) {
  const file = new Blob([trainingResultsCsv(announcement)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `training-results-${announcement.academicYear}-${announcement.term}-${announcement.id}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function PublishedTrainingResults() {
  const { announcements, isReady, error } = usePublicGradeAnnouncements();

  if (!isReady) return <LoadingState label="กำลังโหลดประกาศผลการฝึกอบรม" />;
  if (error) return <ErrorState message={error} />;
  if (!announcements.length) return <p className="text-sm text-muted-foreground">ยังไม่มีประกาศผลการฝึกอบรมที่เผยแพร่</p>;

  return (
    <ul aria-label="ประกาศที่เผยแพร่แล้ว" className="divide-y divide-border">
      {announcements.map((announcement) => (
        <li key={announcement.id} className="space-y-3 py-5 first:pt-0 last:pb-0">
          <h2 className="break-words text-lg font-semibold">{announcement.title}</h2>
          <p className="text-sm text-muted-foreground">{announcement.institutionName} · {announcement.collegeName}</p>
          <p className="text-sm text-muted-foreground">
            ภาคเรียนที่ {announcement.term} ปีการศึกษา {announcement.academicYear} ({GRADE_REPORT_TERM_LABELS[announcement.term]})
          </p>
          <p className="text-sm text-muted-foreground">
            เผยแพร่วันที่ <time dateTime={announcement.publishedAt}>{dateFormatter.format(new Date(announcement.publishedAt))}</time>
          </p>
          {announcement.passList.length ? (
            <details className="rounded-xl border border-border p-3 text-sm">
              <summary className="cursor-pointer font-medium">รายชื่อผู้ผ่านการฝึกอบรม ({announcement.passList.length} คน)</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                {announcement.passList.map(({ studentName }, index) => <li key={index}>{studentName}</li>)}
              </ol>
            </details>
          ) : <p className="text-sm text-muted-foreground">ไม่มีรายชื่อผู้ผ่านการฝึกอบรมในประกาศนี้</p>}
          <Button type="button" variant="outline" aria-label={`ดาวน์โหลดรายชื่อ (CSV): ${announcement.title}`} onClick={() => downloadAnnouncement(announcement)}>
            ดาวน์โหลดรายชื่อ (CSV)
          </Button>
        </li>
      ))}
    </ul>
  );
}
