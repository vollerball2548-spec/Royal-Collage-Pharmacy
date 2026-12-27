"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, FileText } from "lucide-react";

import { newsOnly } from "@/domain/announcements";
import { openAttachment } from "@/roles/shared/features/announcements/announcement-files";
import { usePublicAnnouncements } from "@/roles/shared/features/announcements/use-announcements";

import { NewsBreadcrumb, NewsImage, byLatest, useToday } from "./news-shared";
import { NewsBody } from "./NewsBody";
import { NewsCard, NewsMeta } from "./NewsCard";
import { PAGE_CONTAINER } from "./PageTitle";

export function NewsDetailPage({ id }: { id: string }) {
  const { announcements, isReady } = usePublicAnnouncements();
  const today = useToday();
  const [openError, setOpenError] = useState("");
  const item = announcements.find((a) => a.slug === id || a.id === id);

  const back = (
    <Link href="/news" className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-brand transition hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
      <ArrowLeft className="size-4" aria-hidden="true" />
      กลับไปหน้าข่าวสาร
    </Link>
  );

  if (!isReady) {
    return (
      <div role="status" className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
        <span className="sr-only">กำลังโหลดข่าว...</span>
        <div aria-hidden="true" className="animate-pulse space-y-5 motion-reduce:animate-none">
          <div className="h-5 w-1/3 rounded bg-olive-150" />
          <div className="h-9 rounded bg-olive-150" />
          <div className="aspect-video rounded-3xl bg-olive-150" />
        </div>
      </div>
    );
  }
  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <p className="mb-6 text-lg font-semibold">ไม่พบข่าวนี้ อาจถูกลบหรือย้ายแล้ว</p>
        {back}
      </div>
    );
  }

  // ข่าวที่เกี่ยวข้อง: หมวดเดียวกันก่อน แล้วเติมด้วยข่าวล่าสุด
  const others = byLatest(newsOnly(announcements)).filter((other) => other.id !== item.id);
  const related = [
    ...others.filter((other) => other.category === item.category),
    ...others.filter((other) => other.category !== item.category),
  ].slice(0, 3);

  return (
    <>
      <article className="mx-auto max-w-4xl px-5 py-8 sm:py-12">
        <NewsBreadcrumb article={item.title} />
        <h1 className="mt-6 mb-5 text-2xl leading-normal font-bold text-foreground sm:text-[2rem]">{item.title}</h1>
        <NewsMeta item={item} />

        <div className="relative mt-7 aspect-video overflow-hidden rounded-3xl bg-olive-150 shadow-landing-card">
          <NewsImage news={item} priority sizes="(min-width: 896px) 856px, 100vw" />
        </div>

        <div className="mt-8 space-y-6 rounded-3xl bg-card p-5 text-on-surface-variant shadow-landing-card sm:p-10">
          <p className="border-l-4 border-brand pl-4 text-lg leading-[1.8] font-medium text-foreground">{item.summary}</p>
          {item.body && <NewsBody text={item.body} />}

          {item.gallery?.length ? (
            <div className={`grid gap-4 pt-4 ${item.gallery.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {item.gallery.map((image, i) => (
                <div key={image.ref ?? image.url ?? i} className="relative aspect-video overflow-hidden rounded-2xl bg-olive-150">
                  <NewsImage news={item} image={image} fallback={false} className="object-contain" sizes="(min-width: 896px) 776px, 100vw" />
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

          {item.source && <p className="border-t border-border pt-5 text-sm text-muted-foreground">ที่มา: {item.source}</p>}
        </div>
        <div className="mt-8">{back}</div>
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related-news" className="border-t border-border bg-card py-12 sm:py-16">
          <div className={PAGE_CONTAINER}>
            <h2 id="related-news" className="mb-6 text-xl font-bold text-foreground sm:text-2xl">ข่าวที่เกี่ยวข้อง</h2>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {related.map((other) => <li key={other.id}><NewsCard item={other} today={today} /></li>)}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
