"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { announcementCategoryLabel, newsOnly } from "@/domain/announcements";
import { usePublicAnnouncements } from "@/roles/shared/features/announcements/use-announcements";

import { NewBadge, NewsImage, byLatest, isNew, newsHref, useToday } from "./news-shared";
import collegesStyles from "./CollegesSection.module.css";

const MAX_CARDS = 6;

interface NewsSectionProps {
  showViewAll?: boolean;
}

export function NewsSection({ showViewAll = false }: NewsSectionProps) {
  const today = useToday();
  const { announcements } = usePublicAnnouncements();
  // ข่าวหน้าแรก = ประกาศจากหลังบ้าน (ชุดเดียวกับหน้าข่าวสาร/ดาวน์โหลด) เรียงจากวันที่ประกาศล่าสุด
  const latest = byLatest(newsOnly(announcements)).slice(0, MAX_CARDS);

  return (
    <section
      id="news"
      className="relative scroll-mt-[72px] sm:scroll-mt-[111px] lg:scroll-mt-[149px] overflow-hidden bg-olive-75 pt-16 pb-24 max-sm:bg-card max-sm:pt-2 max-sm:pb-5"
    >
      {/* ลายคลื่นเดียวกับส่วนวิทยาลัย */}
      <div className={`${collegesStyles.bgDecoration} max-sm:hidden`} aria-hidden="true" />

      <div className="relative z-10 mx-auto w-full max-w-[1536px] px-5 max-sm:px-0">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 max-sm:mb-3 max-sm:px-5">
          <h2 className="text-xl font-bold leading-none text-foreground sm:text-[2.2rem]">
            ข่าวสาร
          </h2>
          {showViewAll && (
            <Link
              href="/news"
              className="inline-flex shrink-0 items-center gap-1.5 text-base font-semibold text-brand transition hover:text-olive-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand max-sm:text-sm"
            >
              <span>ดูทั้งหมด</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        {/* ข่าวล่าสุด 6 ใบ: จอกว้าง/แท็บเล็ตแถวละ 3 ใบ 2 แถว / มือถือเลื่อนแนวนอน */}
        <div
          role="region"
          aria-label="ข่าวสารล่าสุด"
          tabIndex={0}
          className="grid gap-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand max-sm:mx-5 max-sm:flex max-sm:flex-nowrap max-sm:snap-x max-sm:snap-mandatory max-sm:gap-3 max-sm:overflow-x-auto max-sm:pb-[5.6px] max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden sm:grid-cols-3"
        >
          {latest.map((news) => (
            <Link
              key={news.id}
              href={newsHref(news)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-[20px] bg-card text-left shadow-landing-card transition duration-200 hover:-translate-y-[5px] hover:shadow-landing-card-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand max-sm:flex-[0_0_78%] max-sm:shrink-0 max-sm:snap-start max-sm:rounded-2xl max-sm:shadow-landing-card-mobile max-sm:hover:translate-y-0"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-olive-150">
                <NewsImage
                  news={news}
                  sizes="(min-width: 1536px) 483px, (min-width: 640px) 33vw, 78vw"
                  // รูปข่าวเป็นรูปคน ยึดขอบบนไม่ให้ตัดหัว / รูปประกาศเป็นภาพระยะใกล้ ใช้กลางภาพ
                  className={`object-cover transition duration-300 group-hover:scale-105 ${news.category === "news" ? "object-top" : ""}`}
                />
                <span className="absolute right-4 top-4 rounded-full bg-olive-500 px-4 py-[5.6px] text-[12.8px] font-medium text-primary-foreground shadow-xs max-sm:top-auto max-sm:right-auto max-sm:bottom-[7.2px] max-sm:left-[7.2px] max-sm:bg-card/92 max-sm:px-[8.8px] max-sm:py-[2.9px] max-sm:text-[10.4px] max-sm:leading-[1.5] max-sm:text-olive-800 max-sm:shadow-none">
                  {announcementCategoryLabel(news.category)}
                </span>
                {isNew(news.publishedAt, today) && (
                  <NewBadge className="absolute top-4 left-4 max-sm:top-[7.2px] max-sm:left-[7.2px] max-sm:px-2 max-sm:py-0.5 max-sm:text-[10px]" />
                )}
              </div>

              <div className="flex flex-1 flex-col px-6 pt-6 pb-8 max-sm:px-[11.2px] max-sm:pt-[10.4px] max-sm:pb-3">
                <h3 className="mb-3 line-clamp-2 text-[1.15rem] font-bold leading-[1.4] text-foreground transition group-hover:text-brand max-sm:mb-[5.6px] max-sm:text-[15px]">
                  {news.title}
                </h3>
                <p className="line-clamp-2 text-[0.95rem] leading-[1.6] text-muted-foreground max-sm:text-[13px] max-sm:leading-[1.45]">
                  {news.summary}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

    </section>
  );
}
