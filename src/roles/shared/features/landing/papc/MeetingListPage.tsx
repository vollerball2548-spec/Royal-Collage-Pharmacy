"use client";

import { useState, type FormEvent } from "react";
import { Building2, CalendarDays, GraduationCap, MapPin, Search, Users } from "lucide-react";

import { SegmentedFilterButton, SegmentedFilterGroup } from "@/components/ui/segmented-filter";
import {
  ACTIVITY_FILTERS, MEETINGS, formatMeetingDate, isMeetingEnded, meetingDateFormat, type ActivityCategory, type Meeting,
} from "./data/meetings";
import { useToday } from "./news-shared";
import { PAGE_CONTAINER, PageTitle } from "./PageTitle";

// หน้างานประชุม — หน้าตาตาม web.pharmacycouncil.org/meeting (ไม่มีแบนเนอร์ เหมือนหน้าย่อยอื่น)
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const LATEST_FIRST = [...MEETINGS].sort((a, b) => b.startDate.localeCompare(a.startDate));

function MeetingRow({ meeting: m, ended }: { meeting: Meeting; ended: boolean }) {
  const date = meetingDateFormat.formatToParts(new Date(m.startDate));
  const part = (type: string) => date.find((p) => p.type === type)?.value;
  const icon = "mt-1 size-[18px] shrink-0";
  return (
    <article className={`flex gap-4 py-6 sm:gap-8 sm:py-8 ${ended ? "text-muted-foreground" : "text-foreground"}`}>
      <time dateTime={m.startDate} className="w-14 shrink-0 text-center sm:w-20">
        <span className="block text-3xl leading-tight font-bold sm:text-4xl">{part("day")}</span>
        <span className="block font-semibold">{part("month")}</span>
        <span className="block text-sm">{part("year")}</span>
      </time>
      <div className="min-w-0 flex-1 space-y-2.5 text-[15px]">
        <h2 className="text-base leading-snug font-semibold sm:text-xl">
          {m.href ? (
            <a href={m.href} target="_blank" rel="noopener noreferrer" className={`hover:text-brand hover:underline ${FOCUS}`}>
              {m.title}
              <span className="sr-only"> (เปิดในแท็บใหม่)</span>
            </a>
          ) : m.title}
        </h2>
        {m.code && (
          <p className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1 text-sm font-semibold ${ended ? "border-border bg-surface-container-low" : "border-olive-200 bg-olive-150 text-brand"}`}>
            <GraduationCap className="size-4 shrink-0" aria-hidden="true" />
            รหัสกิจกรรม: {m.code}
          </p>
        )}
        {m.sample && <p className="w-fit rounded-md bg-surface-container-low px-2.5 py-0.5 text-xs font-semibold">ข้อมูลตัวอย่าง</p>}
        <p className="flex gap-2.5"><MapPin className={icon} aria-hidden="true" />สถานที่ : {m.place}</p>
        <p className="flex gap-2.5">
          <CalendarDays className={icon} aria-hidden="true" />
          <span>
            วันที่จัด : {formatMeetingDate(m.startDate)}
            {m.endDate && ` - ${formatMeetingDate(m.endDate)}`}
            {ended && " (จบแล้ว)"}
          </span>
        </p>
        <div className="flex gap-2.5">
          <Users className={icon} aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span>ผู้เข้าร่วม :</span>
            {m.audiences.map((a) => (
              <span key={a.label} className={`rounded-full px-3 py-0.5 text-sm font-semibold ${a.active && !ended ? "bg-brand text-primary-foreground" : "bg-surface-container-low text-muted-foreground"}`}>
                {a.label}
              </span>
            ))}
            <span className="sm:ml-4">จำนวน : {m.capacity}</span>
          </div>
        </div>
        <p className="flex gap-2.5"><Building2 className={icon} aria-hidden="true" />หน่วยงาน : {m.organizer}</p>
      </div>
    </article>
  );
}

export function MeetingListPage() {
  const today = useToday();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ActivityCategory | "all">("all");
  const shown = LATEST_FIRST.filter(
    (m) => (filter === "all" || m.category === filter) && m.title.toLowerCase().includes(query.toLowerCase())
  );

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuery(String(new FormData(event.currentTarget).get("q") ?? "").trim());
  };

  return (
    <>
      <PageTitle title="งานประชุม" subtitle="ติดตามงานประชุม การสอบ และการอบรมของราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" />
      <div className={`${PAGE_CONTAINER} pt-8 pb-12`}>
        <form role="search" onSubmit={search}>
          <label htmlFor="meeting-search" className="text-lg font-semibold text-foreground">
            ค้นหาการประชุม <span className="ml-1 text-sm font-normal text-muted-foreground">งานประชุมและอบรมสัมมนา</span>
          </label>
          <div className="mt-3 flex gap-3">
            <input id="meeting-search" type="search" name="q" maxLength={100} placeholder="ค้นหาชื่องานประชุม..." className={`h-12 min-w-0 flex-1 rounded-xl border border-border bg-card px-4 text-base text-foreground ${FOCUS}`} />
            <button type="submit" className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-brand px-5 font-semibold text-primary-foreground transition hover:bg-olive-800 sm:px-8 ${FOCUS}`}>
              <Search className="size-[18px]" aria-hidden="true" />
              ค้นหา
            </button>
          </div>
        </form>

        <SegmentedFilterGroup aria-label="กรองประเภทกิจกรรม" className="mt-5 flex-wrap">
          {ACTIVITY_FILTERS.map(({ id, label }) => (
            <SegmentedFilterButton key={id} active={filter === id} aria-controls="meeting-results" onClick={() => setFilter(id)}>
              {label}
            </SegmentedFilterButton>
          ))}
        </SegmentedFilterGroup>

        <div id="meeting-results">
          <p role="status" className="sr-only">พบ {shown.length} งาน</p>
          {shown.length ? (
            <ul className="mt-4 divide-y divide-border">
              {shown.map((m) => <li key={m.id}><MeetingRow meeting={m} ended={isMeetingEnded(m, today)} /></li>)}
            </ul>
          ) : (
            <p className="py-20 text-center text-muted-foreground">{query ? "ไม่พบงานประชุมที่ค้นหา" : "ยังไม่มีกิจกรรมในหมวดนี้"}</p>
          )}
        </div>
      </div>
    </>
  );
}
