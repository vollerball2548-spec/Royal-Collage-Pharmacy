"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CalendarDays, FileText } from "lucide-react";

import { announcementCategoryLabel } from "@/domain/announcements";
import { openAttachment } from "@/roles/shared/features/announcements/announcement-files";
import { usePublicAnnouncements } from "@/roles/shared/features/announcements/use-announcements";

import { NewsImage, formatThaiDate } from "./news-shared";

export function NewsDetailPage({ id }: { id: string }) {
  const { announcements, isReady } = usePublicAnnouncements();
  const [openError, setOpenError] = useState("");
  const item = announcements.find((a) => a.id === id);

  const back = (
    <Link href="/news" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-brand">
      <ArrowLeft className="size-4" aria-hidden="true" />
      กลับไปหน้าข่าวสาร
    </Link>
  );

  if (!isReady) return <p className="py-32 text-center text-muted-foreground">กำลังโหลดข่าว...</p>;
  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <p className="mb-6 text-lg font-semibold">ไม่พบข่าวนี้ อาจถูกลบหรือย้ายแล้ว</p>
        {back}
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
      {back}
      <span className="mt-6 mb-3 block w-fit rounded-full bg-brand px-3 py-1 text-xs font-semibold text-primary-foreground">
        {announcementCategoryLabel(item.category)}
      </span>
      <h1 className="text-2xl font-bold leading-snug text-foreground sm:text-3xl">{item.title}</h1>
      <time dateTime={item.publishedAt} className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
        <CalendarDays className="size-4" aria-hidden="true" />
        {formatThaiDate(item.publishedAt, "long")}
      </time>

      <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-3xl bg-olive-150 shadow-landing-card">
        <NewsImage news={item} sizes="(min-width: 896px) 896px, 100vw" />
      </div>

      <div className="mt-8 space-y-4 rounded-3xl bg-card p-6 leading-relaxed text-on-surface-variant shadow-landing-card sm:p-10">
        <p className="text-lg font-medium text-foreground">{item.summary}</p>
        {item.body && <p className="whitespace-pre-line">{item.body}</p>}

        {item.gallery?.length ? (
          <div className="grid gap-4 pt-4 sm:grid-cols-2">
            {item.gallery.map((image, i) => (
              <div key={image.ref ?? image.url ?? i} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-olive-150">
                <NewsImage news={item} image={image} fallback={false} sizes="(min-width: 640px) 420px, 100vw" />
              </div>
            ))}
          </div>
        ) : null}

        {item.attachment && (
          <div className="pt-4">
            <button
              type="button"
              onClick={() => {
                const attachment = item.attachment;
                if (attachment) {
                  void openAttachment(attachment).catch((problem: unknown) =>
                    setOpenError(problem instanceof Error ? problem.message : "เปิดไฟล์แนบไม่สำเร็จ"),
                  );
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-olive-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <FileText className="size-4" aria-hidden="true" />
              เปิดไฟล์แนบ ({item.attachment.name})
            </button>
            {openError && <p role="alert" className="mt-2 text-sm text-danger">{openError}</p>}
          </div>
        )}
      </div>
    </article>
  );
}
