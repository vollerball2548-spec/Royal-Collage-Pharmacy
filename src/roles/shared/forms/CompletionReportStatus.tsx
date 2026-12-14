import { completionReportSummary, type Application } from "@/domain/applications/model";
import { REPORT_STEPS } from "@/domain/training/guide";
import { AttachmentLink } from "@/roles/shared/components/forms/AttachmentLink";

/** ความคืบหน้าการรายงานผลการฝึกอบรม (ขั้นสุดท้ายผู้เข้าอบรมทำเองผ่าน E-Service สภาเภสัชกรรม) */
export function CompletionReportStatus({ application }: { application: Application }) {
  const report = application.completionReport;
  // ใบที่สำเร็จก่อนมีขั้นรายงานผลไม่มีข้อมูลประกาศ
  if (application.status === "completed" && !report) return <p className="text-sm text-muted-foreground">บันทึกสำเร็จการฝึกอบรมแล้ว (ไม่มีข้อมูลรายงานผลในระบบ)</p>;
  const done = [report?.submittedAt, report?.proposedAt, report?.endorsedAt, report?.forwardedAt, report?.certifiedAt];
  return (
    <section aria-label="การรายงานผลการฝึกอบรม" className="space-y-2">
      <p className="text-sm font-semibold">การรายงานผลการฝึกอบรมและขอใบประกาศนียบัตร</p>
      {report ? <p className="rounded-xl border border-border p-3 text-sm">ผลที่สถาบันรายงาน: {completionReportSummary(report)}</p> : null}
      <ol className="space-y-1 text-sm">
        {REPORT_STEPS.map((step, index) => {
          const at = done[index];
          return (
            <li key={step.title}>
              <span className="font-medium">{index + 1}. {step.title}</span>
              <span className="text-muted-foreground"> — {step.detail}</span>
              {at ? <span className="font-medium text-success"> · เสร็จเมื่อ {new Date(at).toLocaleDateString("th-TH")}</span> : null}
            </li>
          );
        })}
      </ol>
      {report?.announcementFile ? (
        <p className="text-sm">ประกาศรับรองรายชื่อ {report.announcementNo}: <AttachmentLink file={report.announcementFile} application={application} /></p>
      ) : null}
    </section>
  );
}
