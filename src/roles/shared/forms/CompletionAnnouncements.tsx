"use client";

import { AttachmentLink } from "@/roles/shared/components/forms/AttachmentLink";
import { useApplications } from "./use-applications";

/** ประกาศรับรองผลที่ราชวิทยาลัยออกแล้ว — หนึ่งรายการต่อเลขประกาศและหลักสูตร ไม่แสดงรายชื่อบนหน้าเว็บ */
export function CompletionAnnouncements() {
  const { applications } = useApplications();
  const announcements = new Map(applications
    .filter((item) => item.status === "completed" && item.completionReport?.announcementFile)
    .map((item) => [`${item.completionReport!.announcementNo}|${item.offeringId}`, item]));
  return (
    <section aria-labelledby="completion-announcements" className="mb-6 rounded-2xl border border-border bg-card p-5">
      <h2 id="completion-announcements" className="mb-2 font-semibold">ประกาศรับรองผลการฝึกอบรม</h2>
      {announcements.size === 0 ? <p className="text-sm text-muted-foreground">ยังไม่มีประกาศ</p> : (
        <ul className="divide-y divide-border text-sm">
          {[...announcements].map(([key, item]) => (
            <li key={key} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>ประกาศ {item.completionReport!.announcementNo} · {item.offeringTitle}</span>
              <AttachmentLink file={item.completionReport!.announcementFile!} application={item} published />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
