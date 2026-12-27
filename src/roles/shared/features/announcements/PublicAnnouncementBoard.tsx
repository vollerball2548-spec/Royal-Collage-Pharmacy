"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SegmentedFilterButton, SegmentedFilterGroup } from "@/components/ui/segmented-filter";
import { attachmentStorage } from "@/data/attachments/attachment-store";
import {
  ANNOUNCEMENT_CATEGORIES,
  announcementCategoryLabel,
  type Announcement,
  type AnnouncementAttachment,
  type AnnouncementCategory,
} from "@/domain/announcements";
import { ErrorState, LoadingState } from "@/roles/shared/components/workspace/WorkspacePrimitives";

import { usePublicAnnouncements } from "./use-announcements";

const dateFormatter = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" });

const categoryVariant: Record<AnnouncementCategory, "brand" | "danger" | "success" | "warning" | "outline"> = {
  recruitment: "brand",
  exam_eligibility: "warning",
  exam_results: "danger",
  training_certification: "success",
  downloads: "outline",
  news: "brand",
  events: "warning",
  knowledge: "success",
};

function downloadUrl(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
}

async function downloadAttachment(attachment: AnnouncementAttachment) {
  if (attachment.url) {
    const link = document.createElement("a");
    link.href = attachment.url;
    link.download = attachment.name;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.append(link);
    link.click();
    link.remove();
    return;
  }
  if (!attachment.ref) throw new Error("ไม่พบไฟล์แนบของประกาศ");
  const blob = await attachmentStorage.get(attachment.ref);
  const url = URL.createObjectURL(blob);
  downloadUrl(url, attachment.name);
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function PublicAnnouncementBoard() {
  const { announcements, isReady, error } = usePublicAnnouncements();
  const [filter, setFilter] = useState<AnnouncementCategory | "all">("all");
  const [downloading, setDownloading] = useState<string>();
  const [downloadError, setDownloadError] = useState<string>();
  const [refreshMessage, setRefreshMessage] = useState<string>();

  function refreshAnnouncements() {
    window.dispatchEvent(new Event("pcor:announcements-updated"));
    setRefreshMessage("อัปเดตรายการประกาศแล้ว");
  }

  if (!isReady) return <LoadingState label="กำลังโหลดประกาศ" />;
  if (error) return <ErrorState message={error} />;

  const filtered = filter === "all"
    ? announcements
    : announcements.filter((item) => item.category === filter);

  async function handleDownload(item: Announcement) {
    if (!item.attachment) return;
    setDownloadError(undefined);
    setDownloading(item.id);
    try {
      await downloadAttachment(item.attachment);
    } catch (problem) {
      setDownloadError(problem instanceof Error ? problem.message : "ดาวน์โหลดไฟล์ไม่สำเร็จ");
    } finally {
      setDownloading(undefined);
    }
  }

  return (
    <div className="space-y-5">
      <SegmentedFilterGroup aria-label="กรองหมวดหมู่ประกาศ">
        <SegmentedFilterButton active={filter === "all"} onClick={() => setFilter("all")}>
          ทั้งหมด
        </SegmentedFilterButton>
        {ANNOUNCEMENT_CATEGORIES.map((category) => (
          <SegmentedFilterButton
            key={category.id}
            active={filter === category.id}
            onClick={() => setFilter(category.id)}
          >
            {category.label}
          </SegmentedFilterButton>
        ))}
      </SegmentedFilterGroup>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">{refreshMessage ?? `พบ ${filtered.length} ประกาศ`}</p>
        <Button type="button" variant="ghost" size="sm" onClick={refreshAnnouncements}>
          <span aria-hidden="true" className="material-symbols-outlined text-base">refresh</span>
          อัปเดตประกาศ
        </Button>
      </div>

      {downloadError && <p role="alert" className="text-sm text-danger">{downloadError}</p>}

      {!filtered.length ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface-container-low px-5 py-8 text-center text-sm text-muted-foreground">
          ยังไม่มีประกาศในหมวดหมู่นี้
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {filtered.map((item) => (
            <li key={item.id} className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-app-card">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={categoryVariant[item.category]}>{announcementCategoryLabel(item.category)}</Badge>
                {item.pinned && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-warning-on-soft">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">push_pin</span>
                    ปักหมุด
                  </span>
                )}
                <time dateTime={item.publishedAt} className="ml-auto text-xs text-muted-foreground">
                  {dateFormatter.format(new Date(item.publishedAt))}
                </time>
              </div>

              <h3 className="text-base font-semibold leading-snug text-foreground">{item.title}</h3>
              <p className="text-sm leading-6 text-muted-foreground">{item.summary}</p>
              {item.body && (
                <details className="text-sm text-muted-foreground">
                  <summary className="cursor-pointer font-medium text-primary">อ่านรายละเอียด</summary>
                  <p className="mt-2 whitespace-pre-line leading-6">{item.body}</p>
                </details>
              )}

              {item.attachment && (
                <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-border pt-3">
                  <span className="inline-flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                    <span aria-hidden="true" className="material-symbols-outlined text-base text-danger">picture_as_pdf</span>
                    <span className="truncate">{item.attachment.name}</span>
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="ml-auto"
                    disabled={downloading === item.id}
                    aria-label={`ดาวน์โหลด PDF: ${item.title}`}
                    onClick={() => void handleDownload(item)}
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">download</span>
                    {downloading === item.id ? "กำลังดาวน์โหลด..." : "ดาวน์โหลด PDF"}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
