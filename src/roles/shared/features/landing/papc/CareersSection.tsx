"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useLang } from "./LanguageProvider";
import styles from "./CareersSection.module.css";

// เนื้อหาและรูปจากส่วน "สายงานวิชาชีพเภสัชกร" ของ web.pharmacycouncil.org
const CAREERS = [
  { img: "hospital", th: "เภสัชกรโรงพยาบาล", en: "Hospital Pharmacist", descTh: "จัดการระบบยาในโรงพยาบาล ตรวจสอบใบสั่งยา\nและให้คำปรึกษาแก่ทีมสหสาขาวิชาชีพ", descEn: "Manages the hospital medication system, verifies prescriptions\nand advises the multidisciplinary care team." },
  { img: "community", th: "เภสัชกรชุมชน", en: "Community Pharmacist", descTh: "ดูแลสุขภาพประชาชนในร้านยา\nให้คำปรึกษาด้านยาและสุขภาพเบื้องต้น", descEn: "Cares for people's health at the pharmacy,\nadvising on medicines and basic health." },
  { img: "industrial", th: "เภสัชกรอุตสาหการ", en: "Industrial Pharmacist", descTh: "ผู้เชี่ยวชาญด้านกระบวนการผลิต การควบคุมคุณภาพ\nและการพัฒนาตำรับยาในโรงงานอุตสาหกรรม", descEn: "Specialises in manufacturing, quality control\nand formulation development in the pharmaceutical industry." },
  { img: "consumer", th: "เภสัชกรคุ้มครองผู้บริโภค", en: "Consumer Protection Pharmacist", descTh: "เฝ้าระวังความปลอดภัยด้านยาและผลิตภัณฑ์สุขภาพ\nเพื่อให้ประชาชนปลอดภัย", descEn: "Monitors the safety of medicines and health products\nto keep the public safe." },
  { img: "marketing", th: "เภสัชกรการตลาด", en: "Marketing Pharmacist", descTh: "ให้ข้อมูลผลิตภัณฑ์ยาแก่บุคลากรทางการแพทย์\nวางแผนกลยุทธ์การตลาดยาอย่างมีจริยธรรม", descEn: "Informs healthcare professionals about medicines\nand plans ethical pharmaceutical marketing." },
  { img: "research", th: "เภสัชกรวิจัยและพัฒนา", en: "Research & Development Pharmacist", descTh: "วิจัยและพัฒนายาใหม่ ทดสอบทางคลินิก\nเพื่อสร้างนวัตกรรมทางเภสัชกรรม", descEn: "Researches and develops new medicines and runs clinical trials\nto drive pharmaceutical innovation." },
];
const N = CAREERS.length;
const POSITION = { 0: styles.center, 1: styles.right1, 2: styles.right2, [-1]: styles.left1, [-2]: styles.left2 } as Record<number, string>;

export function CareersSection() {
  const { t } = useLang();
  const [current, setCurrent] = useState(1);
  const go = (step: number) => setCurrent((c) => (c + step + N) % N);
  const active = CAREERS[current];

  return (
    <section className={styles.section} aria-labelledby="careers-heading">
      <h2 id="careers-heading" className={styles.title}>
        {t("6 สายงานวิชาชีพเภสัชกร", "6 Pharmacist Career Paths")}
      </h2>
      <p className={styles.subtitle}>
        {t(
          "วิชาชีพเภสัชกรมีความหลากหลายในการปฏิบัติงานเพื่อดูแลประชาชนในมิติต่าง ๆ",
          "The pharmacy profession spans many fields, each caring for people in its own way.",
        )}
      </p>

      <div className={styles.track} aria-roledescription="carousel" aria-label={t("สายงานวิชาชีพเภสัชกร", "Pharmacist careers")}>
        {CAREERS.map((career, i) => {
          // ระยะห่างจากใบกลางแบบวนรอบ: -3..2
          let offset = (i - current + N) % N;
          if (offset > N / 2) offset -= N;
          return (
            <button
              key={career.img}
              type="button"
              tabIndex={-1}
              aria-hidden={offset !== 0}
              onClick={() => setCurrent(i)}
              className={`${styles.card} ${POSITION[offset] ?? styles.hidden}`}
            >
              <Image src={`/images/careers/${career.img}.webp`} alt="" fill sizes="300px" className={styles.image} />
            </button>
          );
        })}
      </div>

      <div className={styles.controls}>
        <button type="button" className={styles.arrow} onClick={() => go(-1)} aria-label={t("สายงานก่อนหน้า", "Previous career")}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <div className={styles.caption} aria-live="polite">
          <h3 className={styles.captionTitle}>{t(active.th, active.en)}</h3>
          <p className={styles.captionText}>{t(active.descTh, active.descEn)}</p>
        </div>
        <button type="button" className={styles.arrow} onClick={() => go(1)} aria-label={t("สายงานถัดไป", "Next career")}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>

      <div className={styles.dots} role="group" aria-label={t("เลือกสายงาน", "Choose a career")}>
        {CAREERS.map((career, i) => (
          <button
            key={career.img}
            type="button"
            className={`${styles.dot} ${i === current ? styles.dotActive : ""}`}
            aria-label={t(`ไปสายงานที่ ${i + 1}: ${career.th}`, `Go to career ${i + 1}: ${career.en}`)}
            aria-current={i === current ? "true" : undefined}
            onClick={() => setCurrent(i)}
          />
        ))}
      </div>
    </section>
  );
}
