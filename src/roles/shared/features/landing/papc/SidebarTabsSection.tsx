/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef, useState } from "react";
import { useLang } from "./LanguageProvider";
import { RoyalCommitteePanel } from "./RoyalCommitteePanel";
import styles from "./SidebarTabsSection.module.css";

type TabId = "history" | "vision" | "committee";

interface MenuItem {
  id: TabId;
  label: string;
  labelEn: string;
}

const MENU_ITEMS: MenuItem[] = [
  { id: "history", label: "ประวัติราชวิทยาลัย", labelEn: "History" },
  { id: "vision", label: "วิสัยทัศน์และพันธกิจ", labelEn: "Vision & Mission" },
  { id: "committee", label: "คณะกรรมการบริหาร", labelEn: "Executive Committee" },
];

// Text copied verbatim from https://papc.pharmacycouncil.org/index.php?option=aboutus&subpage=history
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

const AFFILIATED_COLLEGES = [
  "วิทยาลัยเภสัชบำบัด",
  "วิทยาลัยการคุ้มครองผู้บริโภคด้านยาและสุขภาพ",
  "วิทยาลัยเภสัชกรรมสมุนไพร",
  "วิทยาลัยเภสัชกรรมอุตสาหการ",
  "วิทยาลัยเภสัชกรรมชุมชน",
  "วิทยาลัยการบริหารเภสัชกิจ",
  "วิทยาลัยเภสัชพันธุศาสตร์และเภสัชกรรมแม่นยำ",
];

const KEY_MISSIONS = [
  ["การกำหนดและควบคุมมาตรฐานทางวิชาการ", "กำหนดและกำกับดูแลมาตรฐานทางวิชาการสำหรับผู้มีความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรมในสาขาต่าง ๆ ให้มีคุณภาพ เป็นมาตรฐานเดียวกัน และทัดเทียมระดับสากล"],
  ["การส่งเสริมการศึกษาและการวิจัย", "ส่งเสริมและสนับสนุนการศึกษา การค้นคว้า การวิจัย และการพัฒนาองค์ความรู้ทางเภสัชศาสตร์ในสาขาความเชี่ยวชาญต่าง ๆ รวมถึงการศึกษาต่อเนื่องและการจัดกิจกรรมทางวิชาการ เพื่อให้เกิดความก้าวหน้าทางวิชาการและวิชาชีพ"],
  ["การแลกเปลี่ยนความรู้และการสร้างเครือข่ายความร่วมมือทางวิชาการ", "เป็นศูนย์กลางในการติดต่อ ประสานงาน และแลกเปลี่ยนองค์ความรู้ทางวิชาการ ตลอดจนส่งเสริมความร่วมมือกับสถาบันการศึกษา องค์กรวิชาชีพ สมาคม และหน่วยงานที่เกี่ยวข้องทั้งในประเทศและต่างประเทศ"],
  ["การจัดฝึกอบรมและการสอบผู้เชี่ยวชาญ", "ดำเนินการจัดฝึกอบรมและจัดสอบเพื่อเป็นผู้มีความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรมในสาขาต่าง ๆ ตามที่ได้รับมอบหมายจากคณะกรรมการสภาเภสัชกรรม เพื่อพัฒนาเภสัชกรผู้เชี่ยวชาญให้มีคุณภาพตามมาตรฐานวิชาชีพ"],
] as const;

// เนื้อหาประวัติจากราชวิทยาลัยฯ (ข้อความต้นฉบับที่ผู้ดูแลส่งมา)
function HistoryPanel() {
  // Mobile only: the full text is long, so show the start with "อ่านเพิ่มเติม"
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <h2 className={styles.mainHeading}>ประวัติความเป็นมา</h2>
      <p className="-mt-2 mb-6 text-lg font-semibold text-brand">
        ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย
        <span className="block text-sm font-medium text-muted-foreground">The Royal College of Pharmacy of Thailand</span>
      </p>
      {/* preload="none": ไฟล์ 20 MB โหลดเมื่อกดเล่นเท่านั้น */}
      <video
        controls
        preload="none"
        playsInline
        poster="/videos/rcp-history-poster.jpg"
        className="mb-8 aspect-[4/1] w-full rounded-2xl bg-black shadow-sm"
        aria-label="วีดิทัศน์ประวัติราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย"
      >
        <source src="/videos/rcp-history.mp4" type="video/mp4" />
        เบราว์เซอร์นี้ไม่รองรับการเล่นวิดีโอ
      </video>
      <div id="history-article" className={`${styles.histArticle} ${expanded ? "" : styles.histCollapsed}`}>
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

        <h3 className={styles.histSubheading}>ชื่อ ชื่อย่อ และตราสัญลักษณ์</h3>
        <p>
          ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยเป็นองค์กรทางวิชาการที่จัดตั้งขึ้นในสภาเภสัชกรรม
          ตามข้อบังคับสภาเภสัชกรรม ว่าด้วยราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย พ.ศ. 2567 ข้อ 7
          โดยมีชื่อและชื่อย่ออย่างเป็นทางการ ดังนี้
        </p>
        <div className={styles.histSymbol}>
          <figure className={styles.histSymbolImage}>
            <img
              src="/brand/royal-college/logo-full.png"
              alt="ตราสัญลักษณ์ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย"
              className={`${styles.histLogo} max-w-[180px]`}
            />
            <figcaption>ตราสัญลักษณ์ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย (รวภท.)</figcaption>
          </figure>
          <table className="w-full flex-1 self-center overflow-hidden rounded-xl text-left text-base">
            <thead className="bg-brand text-primary-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">รายการ</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">ชื่ออย่างเป็นทางการ</th>
              </tr>
            </thead>
            <tbody>
              {OFFICIAL_NAMES.map(([label, value]) => (
                <tr key={label} className="border-b border-border odd:bg-olive-75">
                  <th scope="row" className="px-4 py-2.5 font-medium whitespace-nowrap text-foreground">{label}</th>
                  <td className="px-4 py-2.5">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className={styles.histSubheading}>การจัดตั้งสำนักงานราชวิทยาลัย</h3>
        <p>
          ภายหลังการจัดตั้งราชวิทยาลัย ได้มีการจัดตั้งสำนักงานราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย
          ณ <strong>อาคารมหิตลาธิเบศร กระทรวงสาธารณสุข จังหวัดนนทบุรี</strong> เพื่อเป็นศูนย์กลางในการบริหารงาน
          การประสานงาน และการดำเนินกิจกรรมทางวิชาการของราชวิทยาลัยและวิทยาลัยในกำกับ
        </p>
        <p>
          สำนักงานราชวิทยาลัยมีบทบาทสำคัญในการสนับสนุนการดำเนินงานของวิทยาลัยเฉพาะทาง
          ส่งเสริมความร่วมมือระหว่างหน่วยงานที่เกี่ยวข้อง
          ตลอดจนสนับสนุนการพัฒนามาตรฐานการฝึกอบรมและการพัฒนาศักยภาพของผู้ประกอบวิชาชีพเภสัชกรรมสู่ความเชี่ยวชาญเฉพาะทางอย่างเป็นระบบ
        </p>

        <h3 className={styles.histSubheading}>วิทยาลัยในกำกับราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย</h3>
        <p>
          ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยได้รวบรวมวิทยาลัยเฉพาะทางเพื่อกำกับดูแลและส่งเสริมการพัฒนาองค์ความรู้
          การศึกษา การวิจัย และความชำนาญเฉพาะด้านของเภสัชกรภายใต้มาตรฐานทางวิชาการร่วมกัน
          โดยมีวิทยาลัยในกำกับทั้งสิ้น <strong>7 แห่ง</strong> ประกอบด้วย
        </p>
        <ol>
          {AFFILIATED_COLLEGES.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ol>
        <p>
          วิทยาลัยทั้ง 7 แห่งมีบทบาทสำคัญในการพัฒนาความรู้ ความสามารถ และความชำนาญเฉพาะทางของเภสัชกรในแต่ละสาขา
          รวมถึงการจัดฝึกอบรม การส่งเสริมการวิจัย และการพัฒนาองค์ความรู้ทางวิชาการ
          เพื่อให้เภสัชกรผู้เชี่ยวชาญสามารถตอบสนองต่อความต้องการของประชาชนและระบบสุขภาพของประเทศได้อย่างมีประสิทธิภาพ
        </p>

        <h3 className={styles.histSubheading}>บทบาทและภารกิจสำคัญ</h3>
        <p>
          ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยมีบทบาทสำคัญในการส่งเสริม สนับสนุน และยกระดับมาตรฐานวิชาชีพเภสัชกรรม
          โดยมีภารกิจสำคัญที่สามารถสรุปได้ดังนี้
        </p>
        <ol>
          {KEY_MISSIONS.map(([title, detail]) => (
            <li key={title}>
              <strong>{title}</strong>
              <br />
              {detail}
            </li>
          ))}
        </ol>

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
      <button
        type="button"
        className={styles.histMore}
        aria-expanded={expanded}
        aria-controls="history-article"
        onClick={() => {
          // When collapsing, jump back to the top of the article so the reader isn't left far below
          if (expanded) document.getElementById("history-article")?.scrollIntoView({ block: "start" });
          setExpanded((v) => !v);
        }}
      >
        {expanded ? "ย่อเนื้อหา" : "อ่านเพิ่มเติม"}
      </button>
    </>
  );
}

function VisionMissionPanel() {
  return (
    <div className={styles.vmWrapper}>
      <div className={styles.vmCard}>
        <div className={styles.vmContentSide}>
          <div className={styles.vmIconBox}>
            <img src="/images/visionmission/Iconvisionmission1.png" alt="ไอคอนวิสัยทัศน์" />
          </div>
          <h3 className={styles.vmCardTitle}>วิสัยทัศน์</h3>
          <p className={styles.vmCardDesc}>
            เป็นองค์กรหลักในการรับรองมาตรฐานร้านยา
            เพื่อส่งเสริมให้ประชาชนเข้าถึงบริการเภสัชกรรมที่มีคุณภาพ ปลอดภัย และยั่งยืน
          </p>
        </div>
        <div className={styles.vmImageSide}>
          <img
            src="/images/visionmission/visionmission1.png"
            alt="ภาพประกอบวิสัยทัศน์สำนักงานรับรองคุณภาพร้านยา"
            className={styles.vmCardImage}
          />
          <div className={styles.vmImageFade} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.vmCard}>
        <div className={styles.vmContentSide}>
          <div className={styles.vmIconBox}>
            <img src="/images/visionmission/Iconvisionmission2.png" alt="ไอคอนพันธกิจ" />
          </div>
          <h3 className={styles.vmCardTitle}>พันธกิจ</h3>
          <p className={styles.vmCardDesc}>ตรวจประเมิน รับรอง และพัฒนาศักยภาพเภสัชกรชุมชน</p>
        </div>
        <div className={styles.vmImageSide}>
          <img
            src="/images/visionmission/visionmission2.png"
            alt="ภาพประกอบพันธกิจสำนักงานรับรองคุณภาพร้านยา"
            className={styles.vmCardImage}
          />
          <div className={styles.vmImageFade} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.vmCard}>
        <div className={styles.vmContentSide}>
          <div className={styles.vmIconBox}>
            <img src="/images/visionmission/Iconvisionmission3.png" alt="ไอคอนเป้าหมาย" />
          </div>
          <h3 className={styles.vmCardTitle}>เป้าหมาย</h3>
          <div className={styles.vmGoalList}>
            <p>1. ร้านยาทั่วไทยได้มาตรฐานเดียวกัน</p>
            <p>2. ประชาชนใช้ยาอย่างปลอดภัยและสมเหตุผล</p>
            <p>3. ลดความแออัดในโรงพยาบาลด้วยเครือข่ายร้านยา</p>
          </div>
        </div>
        <div className={styles.vmImageSide}>
          <img
            src="/images/visionmission/visionmission3.png"
            alt="ภาพประกอบเป้าหมายสำนักงานรับรองคุณภาพร้านยา"
            className={styles.vmCardImage}
          />
          <div className={styles.vmImageFade} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}


export function SidebarTabsSection() {
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState<TabId>("history");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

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
      setActiveTab(nextItem.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <section id="about" className={`${styles.historySection} scroll-mt-20`} aria-label={t("ข้อมูลราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย", "About the Royal College of Pharmacy of Thailand")}>
      <div className={styles.historyMenu}>
        <h3>
          &quot;{t("ยกระดับวิชาชีพเภสัชกรรม...", "Advancing pharmacy practice...")}
          <br />
          {t("สู่ความเชี่ยวชาญเพื่อสุขภาพของประชาชน", "towards expertise for public health")}&quot;
        </h3>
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
                onClick={() => setActiveTab(item.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={`${styles.menuItem} ${isActive ? styles.active : ""}`}
              >
                {t(item.label, item.labelEn)}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.historyContent}>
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
            </div>
          );
        })}
      </div>
    </section>
  );
}
