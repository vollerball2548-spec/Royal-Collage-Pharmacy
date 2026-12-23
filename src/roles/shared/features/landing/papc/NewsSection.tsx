"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { announcementCategoryLabel } from "@/domain/announcements";
import { usePublicAnnouncements } from "@/roles/shared/features/announcements/use-announcements";

import { NewBadge, NewsImage, byLatest, formatThaiDate, isNew, newsHref, useToday } from "./news-shared";

const MAX_CARDS = 12;

interface NewsSectionProps {
  showViewAll?: boolean;
}

export function NewsSection({ showViewAll = false }: NewsSectionProps) {
  const today = useToday();
  const { announcements } = usePublicAnnouncements();
  // ข่าวหน้าแรก = ประกาศจากหลังบ้าน (ชุดเดียวกับหน้าข่าวสาร/ดาวน์โหลด) เรียงจากวันที่ประกาศล่าสุด
  const latest = byLatest(announcements).slice(0, MAX_CARDS);

  return (
    <section
      id="news"
      className="relative scroll-mt-20 overflow-hidden bg-olive-75 pt-16 pb-24 max-sm:bg-card max-sm:pt-2 max-sm:pb-5"
    >
      {/* Subtle decorative olive SVG wave matching HomeNewsSection */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-44 w-full opacity-45 max-sm:hidden sm:h-60"
      >
        <path
          className="fill-olive-180"
          d="M0,128L80,144C160,160,320,192,480,181.3C640,171,800,117,960,101.3C1120,85,1280,107,1360,117.3L1440,128L1440,240L1360,240C1280,240,1120,240,960,240C800,240,640,240,480,240C320,240,160,240,80,240L0,240Z"
        />
        <path
          className="fill-olive-190"
          fillOpacity="0.6"
          d="M0,192L96,176C192,160,384,128,576,133.3C768,139,960,181,1152,186.7C1344,192,1400,160,1440,144L1440,240L0,240Z"
        />
      </svg>

      <div className="relative z-10 mx-auto w-full px-3 max-sm:px-0 sm:px-[30px] min-[1441px]:max-w-[1920px] min-[1441px]:px-20!">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 max-sm:mb-3 max-sm:px-5">
          <h2 className="text-xl font-bold leading-none text-foreground sm:text-[2.2rem]">
            ข่าวสารและกิจกรรมล่าสุด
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

        {/* ข่าว 12 กล่อง: จอกว้างแถวละ 6 ใบ 2 แถว / แท็บเล็ต 3 คอลัมน์ / มือถือเลื่อนแนวนอน */}
        <div
          role="region"
          aria-label="แถบเลื่อนข่าวสารและกิจกรรมล่าสุด"
          tabIndex={0}
          className="grid gap-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand max-sm:mx-5 max-sm:flex max-sm:flex-nowrap max-sm:snap-x max-sm:snap-mandatory max-sm:gap-3 max-sm:overflow-x-auto max-sm:pb-[5.6px] max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 xl:gap-5"
        >
          {latest.map((news) => (
            <Link
              key={news.id}
              href={newsHref(news)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-[20px] bg-card text-left shadow-landing-card transition duration-200 hover:-translate-y-[5px] hover:shadow-landing-card-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand max-sm:flex-[0_0_46%] max-sm:shrink-0 max-sm:snap-start max-sm:rounded-2xl max-sm:shadow-landing-card-mobile max-sm:hover:translate-y-0"
            >
              <div className="relative h-[220px] xl:h-[160px] w-full overflow-hidden bg-olive-150 max-sm:h-[108px]">
                <NewsImage
                  news={news}
                  sizes="(min-width: 1280px) 17vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 46vw"
                  className="object-cover object-right transition duration-300 group-hover:scale-105"
                />
                <span className="absolute right-4 top-4 rounded-full bg-olive-500 px-4 py-[5.6px] text-[12.8px] font-medium text-primary-foreground shadow-xs max-sm:top-auto max-sm:right-auto max-sm:bottom-[7.2px] max-sm:left-[7.2px] max-sm:bg-card/92 max-sm:px-[8.8px] max-sm:py-[2.9px] max-sm:text-[10.4px] max-sm:leading-[1.5] max-sm:text-olive-800 max-sm:shadow-none">
                  {announcementCategoryLabel(news.category)}
                </span>
                {isNew(news.publishedAt, today) && (
                  <NewBadge className="absolute top-4 left-4 max-sm:top-[7.2px] max-sm:left-[7.2px] max-sm:px-2 max-sm:py-0.5 max-sm:text-[10px]" />
                )}
              </div>

              <div className="flex flex-1 flex-col px-6 pt-6 pb-8 xl:px-5 xl:pt-5 xl:pb-6 max-sm:px-[11.2px] max-sm:pt-[10.4px] max-sm:pb-3">
                <time dateTime={news.publishedAt} className="mb-1.5 text-xs font-medium text-brand max-sm:mb-1 max-sm:text-[10px]">
                  {formatThaiDate(news.publishedAt)}
                </time>
                <h3 className="mb-3 line-clamp-2 text-[1.15rem] xl:text-base font-bold leading-[1.4] text-foreground transition group-hover:text-brand max-sm:mb-[5.6px] max-sm:text-[13.12px]">
                  {news.title}
                </h3>
                <p className="line-clamp-3 text-[0.95rem] xl:text-sm leading-[1.6] text-muted-foreground max-sm:text-[10.88px] max-sm:leading-[1.45]">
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
