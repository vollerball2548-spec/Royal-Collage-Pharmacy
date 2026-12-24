"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Tag, Users } from "lucide-react";
import { SegmentedFilterButton, SegmentedFilterGroup } from "@/components/ui/segmented-filter";
import styles from "./OfficeMeetingsSection.module.css";
import {
  ACTIVITY_CATEGORIES, ACTIVITY_FILTERS, MEETINGS, formatMeetingDate as formatDate, isMeetingEnded, meetingDateFormat as dateFormat, type ActivityCategory,
} from "./data/meetings";
import { useToday } from "./news-shared";

const HOME_LIMIT = 3;

export function OfficeMeetingsSection() {
  const [filter, setFilter] = useState<ActivityCategory | "all">("all");
  const today = useToday();
  // หน้าแรกแสดงเฉพาะงานที่ยังไม่จบ ใกล้สุดก่อน — ทั้งหมดอยู่ที่ /meeting
  const activities = MEETINGS
    .filter((activity) => !isMeetingEnded(activity, today) && (filter === "all" || activity.category === filter))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, HOME_LIMIT);

  return (
    <section id="meetings" className={`${styles.section} scroll-mt-[72px] sm:scroll-mt-[111px] lg:scroll-mt-[149px]`} aria-labelledby="office-meetings-heading">
      <div className={styles.container}>
        <div className={styles.sectionHeader}>
          <h2 id="office-meetings-heading" className={styles.title}>
            กิจกรรมราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย
          </h2>
          <Link href="/meeting" className={styles.viewAll}>
            ดูทั้งหมด
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <SegmentedFilterGroup aria-label="กรองประเภทกิจกรรม" className="mb-4 flex-wrap px-1">
          {ACTIVITY_FILTERS.map(({ id, label }) => (
            <SegmentedFilterButton key={id} active={filter === id} aria-controls="activity-results" onClick={() => setFilter(id)}>
              {label}
            </SegmentedFilterButton>
          ))}
        </SegmentedFilterGroup>
        <p role="status" className="sr-only">{activities.length ? `แสดง ${activities.length} กิจกรรม` : "ไม่พบกิจกรรมในหมวดนี้"}</p>
        <div id="activity-results" className={styles.meetingList}>
          {activities.length === 0 && <p className={styles.empty}>ยังไม่มีกิจกรรมในหมวดนี้</p>}
          {activities.map((m) => {
            const date = dateFormat.formatToParts(new Date(m.startDate));
            const category = ACTIVITY_CATEGORIES.find(({ id }) => id === m.category)?.label;
            return (
            <article key={m.id} className={styles.meetingCard}>
              <time dateTime={m.startDate} className={styles.dateBox}>
                <span className={styles.dateDay}>{date.find(({ type }) => type === "day")?.value}</span>
                <span className={styles.dateMonth}>{date.find(({ type }) => type === "month")?.value}</span>
                <span className={styles.dateYear}>พ.ศ. {date.find(({ type }) => type === "year")?.value}</span>
              </time>
              <div className={styles.meetingContent}>
                {m.sample && <span className={styles.sampleBadge}>ข้อมูลตัวอย่าง</span>}
                <h3 className={styles.meetingTitle}>
                  {m.href ? (
                    <a href={m.href} target="_blank" rel="noopener noreferrer" className={styles.cardLink}>
                      {m.title}
                      <span className="sr-only"> (เปิดในแท็บใหม่)</span>
                    </a>
                  ) : m.title}
                </h3>
                <div className={styles.meetingDetails}>
                  <div className={styles.detailRow}>
                    <span className={styles.detailIcon}>
                      <MapPin size={16} aria-hidden="true" />
                    </span>
                    <span>{m.place}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailIcon}>
                      <CalendarDays size={16} aria-hidden="true" />
                    </span>
                    <span>
                      วันที่จัดกิจกรรม: <time dateTime={m.startDate}>{formatDate(m.startDate)}</time>
                      {m.endDate && <> – <time dateTime={m.endDate}>{formatDate(m.endDate)}</time></>}
                    </span>
                  </div>
                  <div className={styles.detailRowFlex}>
                    <div className={styles.audiencesWrapper}>
                      <span className={styles.detailIcon}>
                        <Users size={16} aria-hidden="true" />
                      </span>
                      <span>ผู้เข้าร่วม :</span>
                      <div className={styles.badges}>
                        {m.audiences.map((a) => (
                          <span key={a.label} className={`${styles.badge} ${a.active ? styles.badgeActive : ""}`}>
                            {a.label}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span>จำนวน : {m.capacity}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailIcon}>
                      <Tag size={16} aria-hidden="true" />
                    </span>
                    <span>ประเภทกิจกรรม: {category} · หน่วยงาน: {m.organizer}</span>
                  </div>
                </div>
              </div>
              <div className={styles.meetingImageWrapper}>
                <Image src={m.image} alt="" fill sizes="280px" className={styles.meetingImage} />
              </div>
            </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
