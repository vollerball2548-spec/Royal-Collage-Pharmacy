"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { SegmentedFilterButton, SegmentedFilterGroup } from "@/components/ui/segmented-filter";
import { ANNOUNCEMENT_CATEGORIES, newsOnly } from "@/domain/announcements";
import { usePublicAnnouncements } from "@/roles/shared/features/announcements/use-announcements";

import { NewsBreadcrumb, byLatest, useToday } from "./news-shared";
import { FeaturedNews, NewsCard } from "./NewsCard";
import { PAGE_CONTAINER, PageTitle } from "./PageTitle";

// หน้าข่าวสาร — ข้อมูลจากระบบประกาศ (admin เพิ่ม/แก้ได้) ข่าวเด่น = ข่าวที่ปักหมุดล่าสุด
const ALL = "all";
const PAGE_SIZE = 9;
const GRID = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7";

function NewsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">กำลังโหลดข่าวสาร...</span>
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
        <div className="mb-10 h-72 rounded-[20px] bg-olive-150 lg:h-96" />
        <div className={GRID}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="overflow-hidden rounded-[20px] border border-border">
              <div className="aspect-video bg-olive-150" />
              <div className="space-y-3 p-6">
                <div className="h-4 w-1/3 rounded bg-olive-150" />
                <div className="h-5 rounded bg-olive-150" />
                <div className="h-4 w-4/5 rounded bg-olive-150" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NewsListPage() {
  const { announcements, isReady, error } = usePublicAnnouncements();
  const today = useToday();
  const [category, setCategory] = useState(ALL);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const all = byLatest(newsOnly(announcements));
  const categories = [
    { id: ALL, label: "ทั้งหมด" },
    ...ANNOUNCEMENT_CATEGORIES.filter((c) => all.some((item) => item.category === c.id)),
  ];
  const q = query.trim().toLowerCase();
  const browsing = !q && category === ALL;
  const featured = browsing ? all.find((item) => item.pinned) ?? all[0] : undefined;
  const filtered = all.filter(
    (item) =>
      item !== featured &&
      (category === ALL || item.category === category) &&
      `${item.title} ${item.summary} ${item.body ?? ""}`.toLowerCase().includes(q),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const shown = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const changePage = (next: number) => {
    setPage(next);
    document.getElementById("news-all")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <PageTitle
        title="ข่าวสารและประชาสัมพันธ์"
        subtitle="อัปเดตข่าวสาร กิจกรรม และองค์ความรู้ด้านเภสัชกรรม"
        breadcrumb={<NewsBreadcrumb />}
      />

      <div className={`${PAGE_CONTAINER} pt-6 pb-14 sm:pt-8 sm:pb-20`}>
        {error && <p role="alert" className="mb-6 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
        {!isReady ? (
          <NewsSkeleton />
        ) : !all.length ? (
          <p className="py-20 text-center text-muted-foreground">ยังไม่มีข่าวสาร</p>
        ) : (
          <>
            <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <SegmentedFilterGroup aria-label="กรองหมวดหมู่ข่าว" className="-mx-4 px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                {categories.map(({ id, label }) => (
                  <SegmentedFilterButton
                    key={id}
                    active={category === id}
                    aria-controls="news-all"
                    onClick={() => {
                      setCategory(id);
                      setPage(1);
                    }}
                  >
                    {label}
                  </SegmentedFilterButton>
                ))}
              </SegmentedFilterGroup>
              <label className="relative block lg:w-80 lg:shrink-0">
                <span className="sr-only">ค้นหาข่าว</span>
                <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  maxLength={100}
                  placeholder="ค้นหาข่าว..."
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  className="h-12 w-full rounded-xl border border-border bg-card pr-4 pl-11 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                />
              </label>
            </div>

            {featured && (
              <section aria-label="ข่าวเด่น" className="mb-12">
                <FeaturedNews item={featured} />
              </section>
            )}

            <section id="news-all" aria-label="รายการข่าว" className="scroll-mt-24 sm:scroll-mt-32 lg:scroll-mt-[165px]">
              <p role="status" className="sr-only">พบ {filtered.length + (featured ? 1 : 0)} ข่าว</p>
              {shown.length > 0 && (
                <>
                  <h2 className="mb-5 text-xl font-bold text-foreground sm:text-2xl">{browsing ? "ข่าวล่าสุด" : "ผลการค้นหา"}</h2>
                  <ul className={GRID}>
                    {shown.map((item) => <li key={item.id}><NewsCard item={item} today={today} /></li>)}
                  </ul>
                </>
              )}
              {!shown.length && !browsing && (
                <div className="rounded-[20px] border border-dashed border-border px-5 py-16 text-center">
                  <Search className="mx-auto mb-4 size-8 text-muted-foreground" aria-hidden="true" />
                  <p className="text-lg font-semibold text-foreground">ไม่พบข่าวที่ค้นหา</p>
                  <p className="mt-1 text-sm text-muted-foreground">ลองใช้คำอื่น หรือเลือกหมวดหมู่อื่น</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setCategory(ALL);
                      setPage(1);
                    }}
                    className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-olive-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    ดูข่าวทั้งหมด
                  </button>
                </div>
              )}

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
