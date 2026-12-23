"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import { ANNOUNCEMENT_CATEGORIES, announcementCategoryLabel, type Announcement } from "@/domain/announcements";
import { usePublicAnnouncements } from "@/roles/shared/features/announcements/use-announcements";

import { NewBadge, NewsImage, byLatest, formatThaiDate, isNew, newsHref, useToday } from "./news-shared";

// หน้าข่าวสาร — หน้าตาตาม pharmacycouncildemo.vercel.app/news ข้อมูลจากระบบประกาศ (admin เพิ่มได้)
const ALL = "all";
const PAGE_SIZE = 9;
const FEATURED_MAX = 3;

function CategoryPill({ item }: { item: Announcement }) {
  return (
    <span className="rounded-full bg-olive-150 px-3 py-1 text-xs font-semibold text-olive-800">
      {announcementCategoryLabel(item.category)}
    </span>
  );
}

function DateLabel({ iso, month = "long" }: { iso: string; month?: "short" | "long" }) {
  return (
    <time dateTime={iso} className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <CalendarDays className="size-3.5" aria-hidden="true" />
      {formatThaiDate(iso, month)}
    </time>
  );
}

function Featured({ items, today }: { items: Announcement[]; today: number | null }) {
  const [index, setIndex] = useState(0);
  const current = items[Math.min(index, items.length - 1)];
  if (!current) return null;
  const go = (step: number) => setIndex((i) => (i + step + items.length) % items.length);

  return (
    <section aria-labelledby="featured-heading" className="mb-14">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 id="featured-heading" className="text-2xl font-bold text-foreground sm:text-[2rem]">เรื่องเด่น</h2>
        {items.length > 1 && (
          <div className="flex gap-3">
            <button type="button" onClick={() => go(-1)} aria-label="เรื่องก่อนหน้า" className="grid size-12 place-items-center rounded-full border border-brand text-brand transition hover:bg-brand hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="เรื่องถัดไป" className="grid size-12 place-items-center rounded-full border border-brand text-brand transition hover:bg-brand hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <article className="grid overflow-hidden rounded-3xl bg-card shadow-landing-card md:grid-cols-[1.5fr_1fr]">
        <div className="relative h-60 bg-olive-150 sm:h-80 md:h-[360px]">
          <NewsImage news={current} sizes="(min-width: 768px) 60vw, 100vw" />
          {isNew(current.publishedAt, today) && <NewBadge className="absolute top-4 left-4" />}
        </div>
        <div className="flex flex-col justify-center gap-4 p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <CategoryPill item={current} />
            <DateLabel iso={current.publishedAt} />
          </div>
          <h3 className="text-xl font-bold leading-snug text-foreground sm:text-2xl">{current.title}</h3>
          <p className="line-clamp-3 leading-relaxed text-muted-foreground">{current.summary}</p>
          <Link href={newsHref(current)} className="self-end rounded-xl border border-olive-300 px-6 py-2.5 text-sm font-semibold text-olive-800 transition hover:bg-olive-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            อ่านเพิ่มเติม
          </Link>
        </div>
      </article>

      {items.length > 1 && (
        <div className="mt-5 flex justify-center gap-2">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`เรื่องเด่นที่ ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={`h-2 rounded-full transition-all ${i === index ? "w-8 bg-brand" : "w-2 bg-olive-200"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function NewsCard({ item, today }: { item: Announcement; today: number | null }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[20px] bg-card shadow-landing-card transition duration-200 hover:-translate-y-1 hover:shadow-landing-card-hover">
      <Link href={newsHref(item)} className="relative block h-52 overflow-hidden bg-olive-150" tabIndex={-1} aria-hidden="true">
        <NewsImage
          news={item}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition duration-300 group-hover:scale-105"
        />
        {isNew(item.publishedAt, today) && <NewBadge className="absolute top-4 left-4" />}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <CategoryPill item={item} />
          <DateLabel iso={item.publishedAt} />
        </div>
        <h3 className="mb-2 line-clamp-2 text-base font-bold leading-snug text-foreground">
          <Link href={newsHref(item)} className="transition hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            {item.title}
          </Link>
        </h3>
        <p className="mb-5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{item.summary}</p>
        <Link href={newsHref(item)} className="mt-auto self-end rounded-lg border border-olive-300 px-4 py-1.5 text-sm font-semibold text-olive-800 transition hover:bg-olive-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          อ่านเพิ่มเติม
          <span className="sr-only">: {item.title}</span>
        </Link>
      </div>
    </article>
  );
}

export function NewsListPage() {
  const { announcements, isReady, error } = usePublicAnnouncements();
  const today = useToday();
  const [category, setCategory] = useState(ALL);
  const [page, setPage] = useState(1);

  const all = byLatest(announcements);
  const pinned = all.filter((item) => item.pinned);
  const featured = (pinned.length ? pinned : all).slice(0, FEATURED_MAX);
  const tabs = [
    { id: ALL, label: "ข่าวทั้งหมด" },
    ...ANNOUNCEMENT_CATEGORIES.filter((c) => all.some((item) => item.category === c.id)),
  ];
  const filtered = category === ALL ? all : all.filter((item) => item.category === category);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const shown = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const changePage = (next: number) => {
    setPage(next);
    document.getElementById("news-all")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <section className="relative h-[240px] overflow-hidden sm:h-[350px]">
        <Image src="/images/banner/photo-counsel.png" alt="" fill priority sizes="100vw" className="object-cover object-right" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-center px-6 text-white">
          <h1 className="text-4xl font-bold sm:text-5xl">ข่าวสาร</h1>
          <p className="mt-3 text-base sm:text-lg">ติดตามทุกข่าวสารและประกาศสำคัญของราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย</p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
        {error && <p role="alert" className="mb-6 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
        {!isReady ? (
          <p className="py-20 text-center text-muted-foreground">กำลังโหลดข่าวสาร...</p>
        ) : !all.length ? (
          <p className="py-20 text-center text-muted-foreground">ยังไม่มีข่าวสาร</p>
        ) : (
          <>
            <Featured items={featured} today={today} />

            <section id="news-all" aria-label="ข่าวทั้งหมด" className="scroll-mt-24">
              <div role="tablist" aria-label="หมวดข่าว" className="mb-8 flex gap-6 overflow-x-auto border-b border-olive-200 [scrollbar-width:none]">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={category === tab.id}
                    onClick={() => {
                      setCategory(tab.id);
                      setPage(1);
                    }}
                    className={`-mb-px shrink-0 border-b-2 pb-3 text-sm font-semibold transition sm:text-base ${
                      category === tab.id ? "border-brand text-brand" : "border-transparent text-muted-foreground hover:text-brand"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((item) => (
                  <NewsCard key={item.id} item={item} today={today} />
                ))}
              </div>

              {pageCount > 1 && (
                <nav aria-label="เลขหน้า" className="mt-10 flex items-center justify-center gap-2">
                  <button type="button" disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)} aria-label="หน้าก่อนหน้า" className="grid size-9 place-items-center rounded-full text-muted-foreground disabled:opacity-40">
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </button>
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => changePage(n)}
                      aria-current={n === currentPage ? "page" : undefined}
                      className={`grid size-9 place-items-center rounded-full text-sm font-semibold ${n === currentPage ? "bg-brand text-primary-foreground" : "text-foreground hover:bg-olive-150"}`}
                    >
                      {n}
                    </button>
                  ))}
                  <button type="button" disabled={currentPage === pageCount} onClick={() => changePage(currentPage + 1)} aria-label="หน้าถัดไป" className="grid size-9 place-items-center rounded-full text-muted-foreground disabled:opacity-40">
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </nav>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
