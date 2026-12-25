"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useLang } from "./LanguageProvider";
import { CollegesOverview } from "./CollegesSection";
import { RoyalCommitteePanel } from "./RoyalCommitteePanel";
import { ROYAL_COLLEGE_REGULATION_URL, ROYAL_DUTIES } from "./data/royal-duties";
import styles from "./SidebarTabsSection.module.css";

type TabId = "history" | "vision" | "committee" | "emblem" | "colleges";

interface MenuItem {
  id: TabId;
  label: string;
  labelEn: string;
}

const MENU_ITEMS: MenuItem[] = [
  { id: "history", label: "ประวัติราชวิทยาลัย", labelEn: "History" },
  { id: "vision", label: "วิสัยทัศน์และพันธกิจ", labelEn: "Vision & Mission" },
  { id: "committee", label: "คณะกรรมการบริหาร", labelEn: "Executive Committee" },
  { id: "emblem", label: "ตราสัญลักษณ์", labelEn: "Emblem" },
  { id: "colleges", label: "วิทยาลัย", labelEn: "Colleges" },
];

const HISTORY_TITLE = "ประวัติราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย";
const FOUNDING_TIMELINE = [
  ["3 พฤษภาคม พ.ศ. 2567", "คณะกรรมการสภาเภสัชกรรมมีมติเห็นชอบร่างข้อบังคับสภาเภสัชกรรม ว่าด้วยราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย"],
  ["19 กันยายน พ.ศ. 2567", "สภานายกพิเศษแห่งสภาเภสัชกรรม (รัฐมนตรีว่าการกระทรวงสาธารณสุข) ให้ความเห็นชอบร่างข้อบังคับสภาเภสัชกรรม ว่าด้วยราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย"],
  ["14 พฤศจิกายน พ.ศ. 2567", "ข้อบังคับสภาเภสัชกรรม ว่าด้วยราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย พ.ศ. 2567 ได้รับการประกาศในราชกิจจานุเบกษา เล่ม 141 ตอนพิเศษ 310 ง"],
  ["15 พฤศจิกายน พ.ศ. 2567", "ข้อบังคับสภาเภสัชกรรม ว่าด้วยราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย พ.ศ. 2567 มีผลบังคับใช้อย่างเป็นทางการ"],
] as const;

const OFFICIAL_NAMES = [
  ["ชื่อภาษาไทย", "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย"],
  ["ชื่อย่อภาษาไทย", "รวภท."],
  ["ชื่อภาษาอังกฤษ", "The Royal College of Pharmacy of Thailand"],
  ["ชื่อย่อภาษาอังกฤษ", "RCPhT."],
] as const;

function HistoryVideo() {
  return (
    <video
      controls
      preload="none"
      playsInline
      poster="/videos/rcp-history-poster.jpg"
      className="mb-6 aspect-video w-full rounded-2xl bg-black object-contain shadow-sm"
      aria-label={`วีดิทัศน์${HISTORY_TITLE}`}
    >
      <source src="/videos/rcp-history.mp4" type="video/mp4" />
      เบราว์เซอร์นี้ไม่รองรับการเล่นวิดีโอ
    </video>
  );
}

// เนื้อหาประวัติจากราชวิทยาลัยฯ (ข้อความต้นฉบับที่ผู้ดูแลส่งมา)
function HistoryPanel() {
  return (
    <>
      <h2 className={styles.mainHeading}>{HISTORY_TITLE}</h2>
      <HistoryVideo />
      <div className={styles.histArticle}>
        <h3 className={styles.histSubheading}>จุดเริ่มต้นของวิชาชีพเภสัชกรรมไทย</h3>
        <p>
          วิชาชีพเภสัชกรรมและการศึกษาเภสัชศาสตร์แผนปัจจุบันของประเทศไทยมีจุดเริ่มต้นขึ้นเมื่อ
          <strong>วันที่ 8 ธันวาคม พ.ศ. 2456</strong> ในรัชสมัยพระบาทสมเด็จพระมงกุฎเกล้าเจ้าอยู่หัว รัชกาลที่ 6
          เมื่อเจ้าพระยาพระเสด็จสุเรนทราธิบดี เสนาบดีกระทรวงธรรมการ ได้ลงนามในระเบียบการจัดนักเรียนแพทย์ผสมยา
          เพื่อวางรากฐานและยกระดับมาตรฐานการศึกษาและการประกอบวิชาชีพเภสัชกรรม
          อันเป็นจุดเริ่มต้นสำคัญของการพัฒนาวิชาชีพเภสัชกรรมไทยและการดูแลสุขภาพของประชาชน
        </p>
        <p>
          นับตั้งแต่นั้นเป็นต้นมา วิชาชีพเภสัชกรรมไทยได้พัฒนาอย่างต่อเนื่องควบคู่กับความก้าวหน้าทางวิทยาศาสตร์การแพทย์ เทคโนโลยี
          และองค์ความรู้ทางเภสัชศาสตร์ ส่งผลให้บทบาทและหน้าที่ของเภสัชกรมีความหลากหลายและครอบคลุมมากยิ่งขึ้น
          ก่อให้เกิดความจำเป็นในการพัฒนาบุคลากรทางเภสัชกรรมให้มีความรู้ ความสามารถ และความชำนาญเฉพาะทางในสาขาต่าง ๆ
          เพื่อรองรับความต้องการของระบบสุขภาพที่เปลี่ยนแปลงไป
        </p>

        <h3 className={styles.histSubheading}>แนวคิดในการจัดตั้งราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย</h3>
        <p>
          ตลอดระยะเวลากว่าหนึ่งทศวรรษ สภาเภสัชกรรมได้ส่งเสริมและสนับสนุนการจัดตั้งวิทยาลัยเฉพาะทางในสาขาต่าง ๆ
          เพื่อดำเนินการฝึกอบรมและพัฒนาเภสัชกรผู้เชี่ยวชาญมาอย่างต่อเนื่อง
          ด้วยความก้าวหน้าขององค์ความรู้ทางเภสัชศาสตร์และเทคโนโลยีที่เปลี่ยนแปลงอย่างรวดเร็ว
          จึงเกิดความจำเป็นในการจัดตั้งองค์กรทางวิชาการส่วนกลาง เพื่อทำหน้าที่ส่งเสริม สนับสนุน
          และกำกับดูแลมาตรฐานการพัฒนาเภสัชกรผู้เชี่ยวชาญให้เป็นไปในทิศทางเดียวกัน
        </p>
        <p>
          <strong>รองศาสตราจารย์ (พิเศษ) เภสัชกรกิตติ พิทักษ์นิตินันท์</strong> อดีตนายกสภาเภสัชกรรม วาระที่ 10
          เป็นผู้ริเริ่มและผลักดันการจัดตั้งราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย
          โดยมีปณิธานที่จะรวบรวมวิทยาลัยเฉพาะทางทั้งหมดไว้ภายใต้องค์กรเดียวกัน เพื่อให้การบริหารจัดการ การกำหนดมาตรฐาน
          และการจัดฝึกอบรมเภสัชกรผู้เชี่ยวชาญในแต่ละสาขามีความสอดคล้องกันและมีมาตรฐานทัดเทียมระดับสากล
        </p>
        <p>
          แนวคิดดังกล่าวนำไปสู่การจัดตั้งราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย
          เพื่อเป็นศูนย์กลางในการประสานความร่วมมือทางวิชาการระหว่างวิทยาลัยเฉพาะทาง
          ตลอดจนส่งเสริมและพัฒนาความเชี่ยวชาญของผู้ประกอบวิชาชีพเภสัชกรรมอย่างเป็นระบบและต่อเนื่อง
        </p>

        <h3 className={styles.histSubheading}>การจัดตั้งราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย</h3>
        <p>การดำเนินการจัดตั้งราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยมีลำดับเหตุการณ์สำคัญ ดังนี้</p>
        <ol className="mb-6! list-none! space-y-4 border-l-2 border-olive-300 pl-6!">
          {FOUNDING_TIMELINE.map(([date, event]) => (
            <li key={date} className="relative">
              <span aria-hidden="true" className="absolute top-2.5 -left-[31px] size-3 rounded-full bg-brand ring-4 ring-olive-150" />
              <span className="block font-semibold text-brand">วันที่ {date}</span>
              {event}
            </li>
          ))}
        </ol>
        <p>
          การจัดตั้งราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยนับเป็นก้าวสำคัญของวงการเภสัชกรรมไทย
          ในการบูรณาการความเชี่ยวชาญจากหลากหลายสาขาเข้าไว้ด้วยกัน เพื่อเสริมสร้างความเข้มแข็งทางวิชาการ
          และยกระดับมาตรฐานการประกอบวิชาชีพเภสัชกรรมของประเทศ
        </p>

        <h3 className={styles.histSubheading}>การพัฒนาวิชาชีพเภสัชกรรมสู่อนาคต</h3>
        <p>
          ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยมุ่งมั่นพัฒนาศักยภาพของเภสัชกรไทยให้มีความรู้ ความสามารถ
          และความเชี่ยวชาญเฉพาะทางในสาขาต่าง ๆ
          สามารถนำองค์ความรู้และทักษะทางวิชาชีพมาประยุกต์ใช้ให้เกิดประโยชน์สูงสุดต่อประชาชนและระบบสุขภาพของประเทศ
        </p>
        <p>
          การพัฒนาเภสัชกรผู้เชี่ยวชาญอย่างต่อเนื่องเป็นกลไกสำคัญในการส่งเสริมความปลอดภัยด้านยา
          ยกระดับคุณภาพการให้บริการทางเภสัชกรรม เสริมสร้างความมั่นคงทางยาของประเทศ
          และสนับสนุนการพัฒนาระบบสาธารณสุขไทยอย่างยั่งยืน
        </p>
        <p>
          ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยจึงมุ่งดำเนินงานตามเจตนารมณ์สำคัญในการพัฒนาวิชาชีพเภสัชกรรมไทย ดังข้อความที่ว่า
        </p>
        <blockquote className="my-6 rounded-2xl border-l-4 border-brand bg-olive-100 px-6 py-5 text-center text-lg leading-relaxed font-semibold text-brand">
          “พัฒนาเภสัชกรไทยสู่ความเชี่ยวชาญ
          <br />
          ยกระดับมาตรฐานวิชาชีพสู่สากล
          <br />
          สร้างความมั่นคงทางยา เพื่อสุขภาพของประชาชนไทย”
        </blockquote>
      </div>
    </>
  );
}

function VisionMissionPanel() {
  return (
    <>
      <h2 className={styles.mainHeading}>วิสัยทัศน์และพันธกิจ</h2>
      <p className="mb-6 rounded-xl bg-surface-container-low p-4 text-muted-foreground">
        ข้อมูลวิสัยทัศน์และพันธกิจอยู่ระหว่างการยืนยันจากราชวิทยาลัย
      </p>
      <section aria-labelledby="royal-duties-heading">
        <h3 id="royal-duties-heading" className={styles.histSubheading}>บทบาทและภารกิจสำคัญ</h3>
        <p className="mb-3">ข้อ ๑๐ ให้ราชวิทยาลัย มีอำนาจและหน้าที่ ดังต่อไปนี้</p>
        <ol className={styles.dutiesList}>
          {ROYAL_DUTIES.map((duty) => <li key={duty}>{duty}</li>)}
        </ol>
        <a href={ROYAL_COLLEGE_REGULATION_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline underline-offset-4">
          อ่านต้นฉบับข้อบังคับ พ.ศ. ๒๕๖๗ หน้า ๓๔–๓๕ (เปิดในแท็บใหม่)
        </a>
      </section>
    </>
  );
}

function EmblemPanel() {
  return (
    <>
      <h2 className={styles.mainHeading}>ตราสัญลักษณ์</h2>
      <figure className="mb-7 flex flex-col items-center gap-3 rounded-2xl bg-surface-container-low p-5 text-center">
        <div className="relative aspect-square w-44 sm:w-52">
          <Image src="/brand/royal-college/logo-full.png" alt="ตราสัญลักษณ์ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" fill sizes="(min-width: 640px) 208px, 176px" className="object-contain" />
        </div>
        <figcaption>ตราสัญลักษณ์ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย (รวภท.)</figcaption>
      </figure>
      <dl className="divide-y divide-border rounded-xl border border-border">
        {OFFICIAL_NAMES.map(([label, value]) => (
          <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <dt className="font-semibold">{label}</dt>
            <dd className="wrap-break-word text-muted-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function SidebarTabsSection() {
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState<TabId>("history");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const selectTab = (id: TabId) => {
    const section = sectionRef.current;
    const content = contentRef.current;
    // เมนูลอยตามจอ ถ้าเลื่อนเลยต้นเนื้อหาไปแล้วต้องพากลับ ไม่งั้นหัวข้อใหม่จะเปิดมาที่กลางหรือท้ายเรื่อง
    if (section && content && content.getBoundingClientRect().top < parseFloat(getComputedStyle(section).scrollMarginTop)) {
      section.scrollIntoView({ behavior: "instant", block: "start" });
    }
    setActiveTab(id);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      nextIndex = (index + 1) % MENU_ITEMS.length;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      nextIndex = (index - 1 + MENU_ITEMS.length) % MENU_ITEMS.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = MENU_ITEMS.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const nextItem = MENU_ITEMS[nextIndex];
      selectTab(nextItem.id);
      tabRefs.current[nextIndex]?.focus({ preventScroll: true });
    }
  };

  return (
    <section ref={sectionRef} id="about" className={`${styles.historySection} scroll-mt-[72px] sm:scroll-mt-[111px] lg:scroll-mt-[149px]`} aria-label={t("ข้อมูลราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย", "About the Royal College of Pharmacy of Thailand")}>
      <div className={styles.historyMenu}>
        <div
          role="tablist"
          aria-label={t("หัวข้อข้อมูลราชวิทยาลัย", "About topics")}
          aria-orientation="vertical"
          className={styles.menuList}
        >
          {MENU_ITEMS.map((item, index) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`sidebar-tab-${item.id}`}
                aria-selected={isActive}
                aria-controls={`sidebar-panel-${item.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => selectTab(item.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={`${styles.menuItem} ${isActive ? styles.active : ""}`}
              >
                {t(item.label, item.labelEn)}
              </button>
            );
          })}
        </div>
      </div>

      <div ref={contentRef} className={styles.historyContent}>
        {MENU_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <div
              key={item.id}
              role="tabpanel"
              id={`sidebar-panel-${item.id}`}
              aria-labelledby={`sidebar-tab-${item.id}`}
              hidden={!isActive}
            >
              {isActive && item.id === "history" && <HistoryPanel />}
              {isActive && item.id === "vision" && <VisionMissionPanel />}
              {isActive && item.id === "committee" && <RoyalCommitteePanel />}
              {isActive && item.id === "emblem" && <EmblemPanel />}
              {isActive && item.id === "colleges" && <CollegesOverview />}
            </div>
          );
        })}
      </div>
    </section>
  );
}
