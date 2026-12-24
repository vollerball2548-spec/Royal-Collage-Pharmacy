"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useLang } from "./LanguageProvider";

// ข้อความอยู่ในตัวภาพแล้ว alt จึงต้องบอกข้อความเดียวกันให้โปรแกรมอ่านหน้าจอ
const SLIDES: { src: string; alt: [th: string, en: string] }[] = [
  {
    src: "/images/banner/banner-1.webp",
    alt: ["ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย ภาพหมู่ผู้แทนราชวิทยาลัย", "The Royal College of Pharmacy of Thailand, group photo of representatives"],
  },
  {
    src: "/images/banner/banner-2.webp",
    alt: ["ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย ภาพหมู่ในชุดครุยและชุดพิธีการ", "The Royal College of Pharmacy of Thailand, group photo in academic gowns and ceremonial dress"],
  },
  {
    src: "/images/banner/banner-3.webp",
    alt: ["ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย เสริมสร้างวิชาชีพเภสัชกรรม เพื่อสุขภาพที่ดีของประชาชน", "The Royal College of Pharmacy of Thailand: strengthening the pharmacy profession for public health"],
  },
  {
    src: "/images/banner/banner-4.webp",
    alt: ["ยกระดับวิชาชีพเภสัชกรรม สู่ความเชี่ยวชาญเฉพาะทาง พัฒนาเภสัชกรผู้เชี่ยวชาญ ส่งเสริมมาตรฐานวิชาชีพ งานวิจัย และองค์ความรู้ เพื่อสุขภาพที่ดีของประชาชน", "Advancing pharmacy towards specialist expertise, professional standards, research and knowledge for public health"],
  },
  {
    src: "/images/banner/banner-5.webp",
    alt: ["วิทยาลัยเฉพาะทางทั้ง 7 แห่ง: เภสัชบำบัด, การคุ้มครองผู้บริโภคด้านยาและสุขภาพ, เภสัชกรรมสมุนไพร, เภสัชกรรมอุตสาหการ, เภสัชกรรมชุมชน, การบริหารเภสัชกิจ, เภสัชพันธุศาสตร์และเภสัชกรรมแม่นยำ", "The seven specialty colleges: pharmacotherapy, consumer protection, herbal pharmacy, industrial pharmacy, community pharmacy, pharmacy administration, pharmacogenomics and precision pharmacy"],
  },
];

const AUTOPLAY_MS = 5000;
const wrap = (index: number) => (index + SLIDES.length) % SLIDES.length;

export function HeroBanner() {
  const { t } = useLang();
  const [current, setCurrent] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!autoplay || hovered || focused || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const timer = window.setTimeout(() => setCurrent((index) => wrap(index + 1)), AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, current, focused, hovered]);

  return (
    <section
      id="home"
      aria-roledescription="carousel"
      aria-label={t("แบนเนอร์ประชาสัมพันธ์ราชวิทยาลัยเภสัชกรรม", "Royal College of Pharmacy announcements")}
      className="relative aspect-[3/1] w-full overflow-hidden bg-brand"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        setCurrent((index) => wrap(index + (e.key === "ArrowRight" ? 1 : -1)));
      }}
    >
      <div className="absolute inset-0" aria-live={!autoplay || focused ? "polite" : "off"}>
        {SLIDES.map((slide, index) => {
          const active = index === current;
          return (
            <div
              key={slide.src}
              role="group"
              aria-roledescription="slide"
              aria-label={t(`สไลด์ที่ ${index + 1} จาก ${SLIDES.length}`, `Slide ${index + 1} of ${SLIDES.length}`)}
              aria-hidden={!active}
              inert={!active}
              className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${active ? "z-10 opacity-100" : "pointer-events-none opacity-0"}`}
            >
              <Image
                src={slide.src}
                alt={t(...slide.alt)}
                fill
                sizes="100vw"
                quality={90}
                preload={index === 0}
                loading={index === 0 ? undefined : "lazy"}
                className="object-cover"
              />
            </div>
          );
        })}
      </div>

      <div className="absolute inset-x-0 bottom-1.5 z-20 mx-auto w-fit sm:bottom-4">
        <button
          type="button"
          className="sr-only focus:not-sr-only focus:absolute focus:bottom-full focus:left-1/2 focus:mb-1 focus:-translate-x-1/2 focus:rounded-full focus:bg-black/75 focus:px-3 focus:py-1 focus:text-xs focus:whitespace-nowrap focus:text-white focus:outline-2 focus:outline-white"
          onClick={() => setAutoplay((value) => !value)}
        >
          {autoplay ? t("หยุดเลื่อนอัตโนมัติ", "Pause autoplay") : t("เปิดเลื่อนอัตโนมัติ", "Resume autoplay")}
        </button>
        <div
          role="group"
          aria-label={t("เลือกสไลด์แบนเนอร์", "Choose banner slide")}
          className="relative isolate flex w-fit items-center px-1.5 before:pointer-events-none before:absolute before:inset-x-0 before:inset-y-[3px] before:-z-10 before:rounded-full before:bg-black/35"
        >
          {SLIDES.map((slide, index) => (
            <button
              key={slide.src}
              type="button"
              aria-label={t(`ไปยังสไลด์ที่ ${index + 1}: ${slide.alt[0]}`, `Go to slide ${index + 1}: ${slide.alt[1]}`)}
              aria-current={current === index ? "true" : undefined}
              onClick={() => setCurrent(index)}
              className={`grid h-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white ${current === index ? "w-[22px]" : "w-3"}`}
            >
              <span aria-hidden="true" className={`h-1.5 rounded-full ${current === index ? "w-4 bg-white" : "w-1.5 bg-white/55"}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
