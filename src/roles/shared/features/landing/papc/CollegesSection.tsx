"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import styles from "./CollegesSection.module.css";
import { useLang } from "./LanguageProvider";

type College = {
  th: string;
  en?: string;
  logo?: string;
  href?: string;
  descTh?: string;
  descEn?: string;
};

// วิทยาลัยที่ยังไม่มีโลโก้ของตัวเอง
const ROYAL_COLLEGE_LOGO = "/brand/royal-college/logo-ui.webp";

// เรียงวิทยาลัยเดิมตามเมนูหน่วยงานของสภา แล้วต่อท้ายด้วยวิทยาลัยที่เพิ่มใหม่
const COLLEGES: College[] = [
  {
    logo: "/images/colleges/cpht.webp",
    href: "https://pharmacotherapy-web.vercel.app/",
    th: "วิทยาลัยเภสัชบำบัดแห่งประเทศไทย",
    en: "College of Pharmacotherapy",
    descTh: "พัฒนาองค์ความรู้และมาตรฐานการดูแลผู้ป่วยด้วยยา เพื่อการใช้ยาอย่างเหมาะสมและปลอดภัย",
    descEn: "Develops knowledge and standards of drug therapy for appropriate, safe medicine use.",
  },
  {
    logo: "/images/colleges/cphcp.webp",
    href: "https://consumer-protection-web.vercel.app/",
    th: "วิทยาลัยการคุ้มครองผู้บริโภคด้านยาและสุขภาพ",
    en: "College of Health Consumer Protection Pharmacy",
    descTh:
      "ส่งเสริมความปลอดภัยด้านยาและการคุ้มครองสิทธิผู้บริโภค ผ่านงานวิชาการและมาตรการกำกับดูแล",
    descEn: "Promotes medicine safety and consumer rights through academic work and regulation.",
  },
  {
    logo: "/images/colleges/cipt.webp",
    href: "https://industrial-pharmacy-web.vercel.app/",
    th: "วิทยาลัยเภสัชกรรมอุตสาหการแห่งประเทศไทย",
    en: "College of Industrial Pharmacy",
    descTh: "สนับสนุนงานพัฒนา ผลิต และควบคุมคุณภาพยา ตามมาตรฐานอุตสาหกรรมและระบบคุณภาพ",
    descEn:
      "Supports drug development, manufacturing and quality control to industrial and quality standards.",
  },
  {
    logo: "/images/colleges/ccpt.webp",
    href: "https://community-pharmacy-web.vercel.app/",
    th: "วิทยาลัยเภสัชกรรมชุมชนแห่งประเทศไทย",
    en: "College of Community Pharmacy",
    descTh: "พัฒนาการบริการเภสัชกรรมในชุมชน การให้คำปรึกษา และการดูแลผู้ใช้ยาอย่างเหมาะสม",
    descEn:
      "Develops community pharmacy services, counselling and appropriate care for medicine users.",
  },
  {
    logo: "/images/colleges/cpat.webp",
    href: "https://pharmaceutical-admin-web.vercel.app/",
    th: "วิทยาลัยการบริหารเภสัชกิจแห่งประเทศไทย",
    en: "College of Pharmacy Administration",
    descTh: "ส่งเสริมการบริหารจัดการระบบยาและบริการเภสัชกรรมให้มีประสิทธิภาพและโปร่งใส",
    descEn: "Promotes efficient, transparent management of medicine systems and pharmacy services.",
  },
  {
    logo: "/images/colleges/cppm.webp",
    href: "https://pharmacogenomics-web.vercel.app/",
    th: "วิทยาลัยเภสัชพันธุศาสตร์และเภสัชกรรมแม่นยำ",
    en: "College of Pharmacogenomics and Precision Pharmacy",
    descTh: "พัฒนาแนวทางการใช้ข้อมูลพันธุกรรมเพื่อเลือกยาและขนาดยาที่เหมาะสมรายบุคคล",
    descEn:
      "Develops the use of genetic data to choose the right medicine and dose for each person.",
  },
  {
    logo: "/images/colleges/chpt.webp",
    href: "https://herbal-pharmacy-web.vercel.app/",
    th: "วิทยาลัยเภสัชกรรมสมุนไพรแห่งประเทศไทย",
    en: "College of Herbal Pharmacy",
    descTh: "ส่งเสริมองค์ความรู้สมุนไพรและผลิตภัณฑ์จากธรรมชาติ เพื่อการใช้ที่ถูกต้องและปลอดภัย",
    descEn: "Advances knowledge of herbs and natural products for correct, safe use.",
  },
  { th: "วิทยาลัยเภสัชกรรมปฐมภูมิ" },
  { th: "วิทยาลัยเภสัชกรรมยาเพื่อการบำบัดรักษาขั้นสูง" },
];

export function CollegesOverview() {
  return (
    <section aria-labelledby="affiliated-colleges-heading" className="text-base leading-[1.9] text-foreground sm:text-[17px]">
      <h2 id="affiliated-colleges-heading" className="mb-4 border-s-4 border-brand ps-3 text-xl leading-snug font-bold sm:text-[22px]">
         วิทยาลัยภายใต้ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย
      </h2>
      <p className="mb-5 indent-8">
        ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทยได้รวบรวมวิทยาลัยเฉพาะทางเพื่อกำกับดูแลและส่งเสริมการพัฒนาองค์ความรู้ การศึกษา การวิจัย และความชำนาญเฉพาะด้านของเภสัชกรภายใต้มาตรฐานทางวิชาการร่วมกัน โดยมีวิทยาลัยภายใต้ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย  ประกอบด้วย
      </p>
      <ol className="mb-5 list-decimal space-y-1 ps-9 sm:ps-[2.625rem]">
        {COLLEGES.map((college) => (
          <li key={college.th}>{college.th.replace(/แห่งประเทศไทย$/, "")}</li>
        ))}
      </ol>
      <p className="indent-8">
        วิทยาลัยทั้ง {COLLEGES.length} แห่งมีบทบาทสำคัญในการพัฒนาความรู้ ความสามารถ และความชำนาญเฉพาะทางของเภสัชกรในแต่ละสาขา รวมถึงการจัดฝึกอบรม การส่งเสริมการวิจัย และการพัฒนาองค์ความรู้ทางวิชาการ เพื่อให้เภสัชกรผู้เชี่ยวชาญสามารถตอบสนองต่อความต้องการของประชาชนและระบบสุขภาพของประเทศได้อย่างมีประสิทธิภาพ
      </p>
    </section>
  );
}

export function CollegesSection() {
  const { t } = useLang();
  return (
    <section
      id="colleges"
      aria-labelledby="colleges-heading"
      className={`${styles.section} scroll-mt-[72px] sm:scroll-mt-[111px] lg:scroll-mt-[149px]`}
    >
      <div className={styles.bgDecoration} aria-hidden="true" />
      <div className="relative mx-auto max-w-[1536px] p-5">
        <h2
          id="colleges-heading"
          className="mb-9 text-2xl leading-normal font-bold text-foreground sm:text-[32px]"
        >
          {t("วิทยาลัยเฉพาะทาง", "Specialty colleges")}
        </h2>
        <ul className="grid gap-6 lg:grid-cols-2">
          {COLLEGES.map((c) => {
            const content = (
              <>
                <Image src={c.logo ?? ROYAL_COLLEGE_LOGO} alt="" width={72} height={72} className="size-12 shrink-0 object-contain sm:size-[72px]" />
                <span className="min-w-0">
                  <span className="block pe-6 text-base font-bold text-foreground sm:text-[1.15rem]">
                    {t(c.th, c.en ?? c.th)}
                  </span>
                  {c.descTh && (
                    <span className="mt-1.5 block text-[0.9rem] leading-relaxed text-muted-foreground">
                      {t(c.descTh, c.descEn ?? c.descTh)}
                    </span>
                  )}
                </span>
                <ArrowUpRight className="absolute top-5 right-5 size-4 text-foreground sm:top-8 sm:right-8 sm:size-5" aria-hidden="true" />
              </>
            );
            return (
              <li key={c.th}>
                {c.href ? (
                  <a href={c.href} target="_blank" rel="noopener noreferrer" className={styles.card}>
                    {content}
                    <span className="sr-only">{t(" (เปิดในแท็บใหม่)", " (opens in a new tab)")}</span>
                  </a>
                ) : (
                  // ยังไม่มีเว็บ: หน้าตาเหมือนกดได้ แต่ยังไม่ใส่ลิงก์
                  <div className={`${styles.card} cursor-pointer`}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
