"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import styles from "./CollegesSection.module.css";
import { useLang } from "./LanguageProvider";

// วิทยาลัยในกำกับ 7 แห่ง — หน้าตาและลิงก์ตามส่วน "วิทยาลัยสภาเภสัชกรรมแห่งประเทศไทย" ของ pharmacycouncildemo.vercel.app/department
// ชื่อภาษาอังกฤษยังต้องให้ราชวิทยาลัยยืนยัน
const COLLEGES = [
  {
    logo: "/images/colleges/cpht.webp",
    href: "https://college-of-pharmacotherapy.vercel.app/",
    th: "วิทยาลัยเภสัชบำบัด",
    en: "College of Pharmacotherapy",
    descTh: "พัฒนาองค์ความรู้และมาตรฐานการดูแลผู้ป่วยด้วยยา เพื่อการใช้ยาอย่างเหมาะสมและปลอดภัย",
    descEn: "Develops knowledge and standards of drug therapy for appropriate, safe medicine use.",
  },
  {
    logo: "/images/colleges/cphcp.webp",
    href: "https://college-of-pharmaceutical-and-healt.vercel.app/",
    th: "วิทยาลัยการคุ้มครองผู้บริโภคด้านยาฯ",
    en: "College of Health Consumer Protection Pharmacy",
    descTh:
      "ส่งเสริมความปลอดภัยด้านยาและการคุ้มครองสิทธิ ผู้บริโภค ผ่านงานวิชาการและมาตรการกำกับดูแล",
    descEn: "Promotes medicine safety and consumer rights through academic work and regulation.",
  },
  {
    logo: "/images/colleges/cipt.webp",
    href: "https://college-of-industrial-pharmacy.vercel.app/",
    th: "วิทยาลัยเภสัชกรรมอุตสาหการ",
    en: "College of Industrial Pharmacy",
    descTh: "สนับสนุนงานพัฒนา ผลิต และควบคุมคุณภาพยา ตามมาตรฐานอุตสาหกรรมและระบบคุณภาพ",
    descEn:
      "Supports drug development, manufacturing and quality control to industrial and quality standards.",
  },
  {
    logo: "/images/colleges/ccpt.webp",
    href: "https://college-of-community-pharmacy.vercel.app/",
    th: "วิทยาลัยเภสัชกรรมชุมชน",
    en: "College of Community Pharmacy",
    descTh: "พัฒนาการบริการเภสัชกรรมในชุมชน การให้คำปรึกษา และการดูแลผู้ใช้ยาอย่างเหมาะสม",
    descEn:
      "Develops community pharmacy services, counselling and appropriate care for medicine users.",
  },
  {
    logo: "/images/colleges/cpat.webp",
    href: "https://college-of-pharmacy-administration.vercel.app/",
    th: "วิทยาลัยการบริหารเภสัชกิจ",
    en: "College of Pharmacy Administration",
    descTh: "ส่งเสริมการบริหารจัดการระบบยาและบริการ เภสัชกรรม ให้มีประสิทธิภาพและโปร่งใส",
    descEn: "Promotes efficient, transparent management of medicine systems and pharmacy services.",
  },
  {
    logo: "/images/colleges/cppm.webp",
    href: "https://college-of-pharmacogenomics-and-pre.vercel.app/",
    th: "วิทยาลัยเภสัชพันธุศาสตร์และเภสัชกรรมแม่นยำ",
    en: "College of Pharmacogenomics and Precision Pharmacy",
    descTh: "พัฒนาแนวทางการใช้ข้อมูลพันธุกรรมเพื่อเลือกยา และขนาดยาที่เหมาะสมรายบุคคล",
    descEn:
      "Develops the use of genetic data to choose the right medicine and dose for each person.",
  },
  {
    logo: "/images/colleges/chpt.webp",
    href: "https://college-of-herbal-pharmacy.vercel.app/",
    th: "วิทยาลัยเภสัชกรรมสมุนไพร",
    en: "College of Herbal Pharmacy",
    descTh: "ส่งเสริมองค์ความรู้สมุนไพรและผลิตภัณฑ์จาก ธรรมชาติ เพื่อการใช้ที่ถูกต้องและปลอดภัย",
    descEn: "Advances knowledge of herbs and natural products for correct, safe use.",
  },
];

export function CollegesSection() {
  const { t } = useLang();
  return (
    <section
      id="colleges"
      aria-labelledby="colleges-heading"
      className={`${styles.section} scroll-mt-20`}
    >
      <div className={styles.bgDecoration} aria-hidden="true" />
      <div className="relative mx-auto max-w-[1536px] p-5">
        <h2
          id="colleges-heading"
          className="mb-9 text-2xl leading-normal font-bold text-foreground sm:text-[32px]"
        >
          {t("ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย", "Colleges of the Pharmacy Council of Thailand")}
        </h2>
        <ul className="grid gap-6 lg:grid-cols-2">
          {COLLEGES.map((c) => (
            <li key={c.th}>
              <a href={c.href} target="_blank" rel="noopener noreferrer" className={styles.card}>
                <Image
                  src={c.logo}
                  alt=""
                  width={72}
                  height={72}
                  className="size-[72px] shrink-0 object-contain"
                />
                <span className="min-w-0">
                  <span className="block pr-8 text-[1.15rem] font-bold text-foreground">
                    {t(c.th, c.en)}
                  </span>
                  <span className="mt-1.5 block text-[0.9rem] leading-relaxed text-muted-foreground">
                    {t(c.descTh, c.descEn)}
                  </span>
                </span>
                <ArrowUpRight
                  className="absolute top-8 right-8 size-5 text-foreground"
                  aria-hidden="true"
                />
                <span className="sr-only">{t(" (เปิดในแท็บใหม่)", " (opens in a new tab)")}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
