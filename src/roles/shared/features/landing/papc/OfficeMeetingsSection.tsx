import Image from "next/image";
import { CalendarDays, MapPin, Tag, Users } from "lucide-react";
import styles from "./OfficeMeetingsSection.module.css";

import Link from "next/link";
import { MEETINGS } from "./data/meetings";

// Layout ported 1:1 from https://pharmacy-web-olive.vercel.app/home (HomeMeetings); mockup data.
export function OfficeMeetingsSection() {
  return (
    <section id="meetings" className={`${styles.section} scroll-mt-20`} aria-labelledby="office-meetings-heading">
      <div className={styles.container}>
        <div className={styles.sectionHeader}>
          <h2 id="office-meetings-heading" className={styles.title}>
            การสอบ การฝึกอบรม และกิจกรรมราชวิทยาลัย
          </h2>
        </div>

        <div className={styles.meetingList}>
          {MEETINGS.map((m) => (
            <article key={m.title} className={styles.meetingCard}>
              <div className={styles.dateBox}>
                <span className={styles.dateDay}>{m.day}</span>
                <span className={styles.dateMonth}>{m.month}</span>
              </div>
              <div className={styles.meetingContent}>
                <h3 className={styles.meetingTitle}>
                  {/* Stretched link: the whole card opens the admission page (no per-event page yet) */}
                  <Link href="/admission" className={styles.cardLink}>
                    {m.title}
                  </Link>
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
                    <span>วันที่จัดประชุม : {m.dates}</span>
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
                    <span>หมวดหมู่ : {m.category}</span>
                  </div>
                </div>
              </div>
              <div className={styles.meetingImageWrapper}>
                <Image src={m.image} alt="" fill sizes="280px" className={styles.meetingImage} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
