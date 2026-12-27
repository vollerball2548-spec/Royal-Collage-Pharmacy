import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";

import { announcementCategoryLabel, type Announcement } from "@/domain/announcements";

import { NewBadge, NewsImage, formatThaiDate, isNew, newsHref } from "./news-shared";

const CARD =
  "group h-full overflow-hidden rounded-[20px] border border-border bg-card shadow-landing-card transition duration-300 hover:border-brand/30 hover:shadow-landing-card-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none";
const PHOTO = "object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100";

export function NewsMeta({ item, today = null }: { item: Announcement; today?: number | null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <span className="flex items-center gap-2">
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-on-soft">
          {announcementCategoryLabel(item.category)}
        </span>
        {/* ภาพปกมีตัวหนังสือในภาพ จึงไม่วางป้ายทับรูป */}
        {isNew(item.publishedAt, today) && <NewBadge className="px-1.5! py-0.5! text-[10px]!" />}
      </span>
      <time dateTime={item.publishedAt} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <CalendarDays className="size-3.5" aria-hidden="true" />
        {formatThaiDate(item.publishedAt, "long")}
      </time>
    </div>
  );
}

/** การ์ดข่าว: รูป 16:9 หัวข้อ 2–3 บรรทัด คำโปรย 3 บรรทัด สูงเท่ากันทั้งแถว */
export function NewsCard({ item, today }: { item: Announcement; today: number | null }) {
  return (
    <Link href={newsHref(item)} className={`${CARD} flex flex-col hover:-translate-y-1 motion-reduce:hover:translate-y-0`}>
      <div className="relative aspect-video w-full overflow-hidden bg-olive-150">
        <NewsImage news={item} sizes="(min-width: 1536px) 480px, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className={PHOTO} />
      </div>
      <div className="flex flex-1 flex-col p-5 lg:p-6">
        <NewsMeta item={item} today={today} />
        <h3 className="mt-3.5 line-clamp-3 min-h-[3em] text-lg leading-normal font-semibold text-foreground transition-colors group-hover:text-brand">
          {item.title}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-[1.7] text-muted-foreground">{item.summary}</p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-brand">
          อ่านเพิ่มเติม
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
