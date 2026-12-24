"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import { ANNOUNCEMENT_CATEGORIES, announcementCategoryLabel, type Announcement } from "@/domain/announcements";
import { usePublicAnnouncements } from "@/roles/shared/features/announcements/use-announcements";

import { NewBadge, NewsImage, byLatest, formatThaiDate, isNew, newsHref, useToday } from "./news-shared";
import { PAGE_CONTAINER, PageTitle } from "./PageTitle";

// หน้าข่าวสาร — หน้าตาตาม web.pharmacycouncil.org/news (ไม่มีเรื่องเด่น) ข้อมูลจากระบบประกาศ (admin เพิ่มได้)
const ALL = "all";
const PAGE_SIZE = 12;

// จอกว้าง 3 ใบต่อแถว / แท็บเล็ต-โน้ตบุ๊ก 2 ใบ / มือถือเป็นรายการ รูปเล็กอยู่ซ้าย
function NewsCard({ item, today }: { item: Announcement; today: number | null }) {
  return (
    <Link
      href={newsHref(item)}
      className="group flex h-full items-center gap-3.5 border-b border-border py-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:flex-col sm:items-stretch sm:gap-0 sm:overflow-hidden sm:rounded-[20px] sm:border sm:border-black/3 sm:bg-card sm:py-0 sm:shadow-[0_4px_20px_rgb(0_0_0/0.04)] sm:transition sm:duration-400 sm:hover:-translate-y-2 sm:hover:border-brand/10 sm:hover:shadow-[0_20px_40px_rgb(0_0_0/0.08)]"
    >
      <div className="relative aspect-video w-32 flex-none overflow-hidden rounded-[14px] bg-olive-150 sm:w-full sm:rounded-none">
        <NewsImage
          news={item}
          sizes="(min-width: 1441px) 30vw, (min-width: 640px) 45vw, 128px"
          // รูปข่าวเป็นรูปคน ยึดขอบบนไม่ให้ตัดหัว (เหมือนหน้าแรก)
          className={`object-cover transition duration-700 sm:group-hover:scale-110 ${item.category === "news" ? "object-top" : ""}`}
        />
        {isNew(item.publishedAt, today) && (
          <NewBadge className="absolute top-1.5 left-1.5 max-sm:px-1.5 max-sm:py-0.5 max-sm:text-[10px] sm:top-4 sm:left-4" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col sm:p-4 min-[90.0625rem]:p-6">
        <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 sm:mb-2.5 sm:justify-between min-[90.0625rem]:mb-4">
          <span className="rounded-full border border-blue-200 bg-blue-100 px-2 py-0.5 text-[11.2px] font-semibold text-blue-800 sm:px-3 sm:py-1">
            {announcementCategoryLabel(item.category)}
          </span>
          <time dateTime={item.publishedAt} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatThaiDate(item.publishedAt, "long")}
          </time>
        </div>
        <h2 className="mb-1 line-clamp-2 text-[15.2px] leading-[1.35] font-semibold text-foreground transition-colors duration-300 sm:mb-2 sm:text-base sm:leading-6 sm:group-hover:text-brand min-[90.0625rem]:mb-3 min-[90.0625rem]:text-xl min-[90.0625rem]:leading-[1.4]">
          {item.title}
        </h2>
        <p className="line-clamp-1 text-[12.5px] leading-[1.4] text-muted-foreground sm:line-clamp-3 sm:text-sm sm:leading-5 min-[90.0625rem]:text-[15px] min-[90.0625rem]:leading-[1.6]">
          {item.summary}
        </p>
        <div className="mt-auto hidden justify-end pt-3 sm:flex min-[90.0625rem]:pt-5" aria-hidden="true">
          <span className="rounded-lg border border-border px-5 py-1.5 text-[13.6px] font-semibold text-brand transition duration-300 group-hover:border-brand group-hover:bg-brand group-hover:text-primary-foreground">
            อ่านเพิ่มเติม
          </span>
        </div>
      </div>
    </Link>
  );
}

export function NewsListPage() {
  const { announcements, isReady, error } = usePublicAnnouncements();
  const today = useToday();
  const [category, setCategory] = useState(ALL);
  const [page, setPage] = useState(1);

  const all = byLatest(announcements);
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
      <PageTitle title="ข่าวสาร" subtitle="ติดตามทุกข่าวสารสำคัญของราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" />

      <div className={`${PAGE_CONTAINER} pt-6 pb-10 sm:pb-12`}>
        {error && <p role="alert" className="mb-6 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
        {!isReady ? (
          <p className="py-20 text-center text-muted-foreground">กำลังโหลดข่าวสาร...</p>
        ) : !all.length ? (
          <p className="py-20 text-center text-muted-foreground">ยังไม่มีข่าวสาร</p>
        ) : (
          <>
            <section id="news-all" aria-label="ข่าวทั้งหมด" className="scroll-mt-24 sm:scroll-mt-32 lg:scroll-mt-[165px]">
              <div role="tablist" aria-label="หมวดข่าว" className="-mx-4 mb-1.5 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:mb-7 sm:gap-8 sm:px-0 sm:shadow-[inset_0_-2px_0_var(--border)] min-[90.0625rem]:mb-12 min-[90.0625rem]:gap-12">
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
                    className={`relative shrink-0 rounded-full border px-4 py-2 text-[13.4px] whitespace-nowrap transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand sm:rounded-none sm:border-0 sm:bg-transparent sm:px-0 sm:py-3.5 sm:text-base sm:font-medium min-[90.0625rem]:py-5 min-[90.0625rem]:text-[17px] ${
                      category === tab.id
                        ? "border-olive-200 bg-olive-200 font-semibold text-foreground sm:text-brand sm:after:absolute sm:after:inset-x-0 sm:after:bottom-0 sm:after:h-1 sm:after:rounded-t-full sm:after:bg-brand"
                        : "border-border bg-card text-muted-foreground hover:text-brand"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <ul className="grid sm:grid-cols-2 sm:gap-5 min-[90.0625rem]:grid-cols-3 min-[90.0625rem]:gap-10">
                {shown.map((item) => (
                  <li key={item.id}>
                    <NewsCard item={item} today={today} />
                  </li>
                ))}
              </ul>

              {pageCount > 1 && (
                <nav aria-label="เลขหน้า" className="mt-6 flex items-center justify-center gap-2 sm:mt-16 sm:gap-3">
                  <button type="button" disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)} aria-label="หน้าก่อนหน้า" className="grid size-10 place-items-center rounded-full text-muted-foreground disabled:opacity-40">
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </button>
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => changePage(n)}
                      aria-current={n === currentPage ? "page" : undefined}
                      className={`grid size-10 place-items-center rounded-full font-semibold ${n === currentPage ? "bg-brand text-primary-foreground" : "text-foreground hover:bg-olive-150"}`}
                    >
                      {n}
                    </button>
                  ))}
                  <button type="button" disabled={currentPage === pageCount} onClick={() => changePage(currentPage + 1)} aria-label="หน้าถัดไป" className="grid size-10 place-items-center rounded-full text-muted-foreground disabled:opacity-40">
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
