"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { institutionInfo } from "@/roles/shared/data";
import { useLang } from "./LanguageProvider";
import styles from "./HeroBanner.module.css";

interface BannerSlide {
  id: string;
  photo: string;
  /** ตำแหน่งโฟกัสของรูปเมื่อถูกครอปตามขนาดจอ */
  photoPosition: string;
  tag?: [th: string, en: string];
  title: [th: string, en: string];
  highlight: [th: string, en: string];
  text: [th: string, en: string];
  chips?: [th: string, en: string][];
  href?: string;
  cta?: [th: string, en: string];
}

// รูปเป็นพื้นหลังอย่างเดียว ตัวหนังสือเป็น HTML จึงเต็มจอได้ทุกขนาดโดยตัวหนังสือไม่ถูกครอปและสลับภาษาได้
const SLIDES: BannerSlide[] = [
  {
    id: "banner-royal-college",
    photo: "/images/banner/photo-lab.png",
    photoPosition: "object-[85%_50%]",
    title: ["ยกระดับวิชาชีพเภสัชกรรม", "Advancing Pharmacy Practice"],
    highlight: ["สู่ความเชี่ยวชาญเฉพาะทาง", "Towards Specialised Expertise"],
    text: [
      "พัฒนาเภสัชกรผู้เชี่ยวชาญ ส่งเสริมมาตรฐานวิชาชีพ งานวิจัย และองค์ความรู้ เพื่อสุขภาพที่ดีของประชาชน",
      "Developing specialist pharmacists and promoting professional standards, research and knowledge for better public health.",
    ],
  },
  {
    id: "banner-admission",
    photo: "/images/banner/photo-counsel.png",
    photoPosition: "object-[88%_50%]",
    tag: ["หลักสูตรฝึกอบรม", "Training Programmes"],
    title: ["สมัครฝึกอบรม", "Apply for"],
    highlight: ["หลักสูตรเฉพาะทาง", "Specialty Training"],
    text: [
      "ยื่นใบสมัคร ชำระค่าธรรมเนียม และติดตามสถานะได้ครบในระบบสมาชิกออนไลน์",
      "Apply, pay fees and track your status in the online member system.",
    ],
    href: "/admission",
    cta: ["สมัครเลย", "Apply now"],
  },
  {
    id: "banner-colleges",
    photo: "/images/banner/photo-shelf.png",
    photoPosition: "object-[50%_30%]",
    title: ["วิทยาลัยเฉพาะทาง", "Specialty Colleges"],
    highlight: ["7 แห่ง", "Seven"],
    text: [
      "ภายใต้ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย",
      "Under The Royal College of Pharmacy of Thailand",
    ],
    chips: [
      ["เภสัชบำบัด", "Pharmacotherapy"],
      ["คุ้มครองผู้บริโภคด้านยาและสุขภาพ", "Health Consumer Protection"],
      ["เภสัชกรรมอุตสาหการ", "Industrial Pharmacy"],
      ["เภสัชกรรมชุมชน", "Community Pharmacy"],
      ["การบริหารเภสัชกิจ", "Pharmacy Administration"],
      ["เภสัชพันธุศาสตร์และเภสัชกรรมแม่นยำ", "Pharmacogenomics & Precision Pharmacy"],
      ["เภสัชกรรมสมุนไพร", "Herbal Pharmacy"],
    ],
    href: "/#colleges",
    cta: ["ดูวิทยาลัยทั้งหมด", "View all colleges"],
  },
];

const AUTOPLAY_MS = 2000;

// ตำแหน่งของแถบสไลด์เป็นคลาสคงที่ (โปรเจกต์ไม่ใช้ inline style) — ต้องมีครบ N + 2 ตำแหน่ง
const TRACK_OFFSETS = [
  "translate-x-0",
  "-translate-x-full",
  "-translate-x-[200%]",
  "-translate-x-[300%]",
  "-translate-x-[400%]",
] as const;
const N = SLIDES.length;
// Track = [clone of last, ...slides, clone of first] so it can keep sliding left forever
const TRACK = [SLIDES[N - 1], ...SLIDES, SLIDES[0]];

export function HeroBanner() {
  // pos is the index in TRACK; real slides live at 1..N
  const { t } = useLang();
  const [pos, setPos] = useState(1);
  const [animate, setAnimate] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const current = (pos - 1 + N) % N;

  const prev = useCallback(() => {
    setAnimate(true);
    setPos((p) => (p <= 0 ? p : p - 1));
  }, []);

  const next = useCallback(() => {
    setAnimate(true);
    setPos((p) => (p >= N + 1 ? p : p + 1));
  }, []);

  // After sliding onto a clone, jump (without animation) to the matching real slide
  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (pos === N + 1) {
      setAnimate(false);
      setPos(1);
    } else if (pos === 0) {
      setAnimate(false);
      setPos(N);
    }
  };

  // Re-enable animation on the frame after an instant jump
  useEffect(() => {
    if (animate) return;
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setAnimate(true)),
    );
    return () => cancelAnimationFrame(id);
  }, [animate]);

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(next, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [paused, next]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      prev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      next();
    }
  };

  return (
    <section
      id="home"
      aria-roledescription="carousel"
      aria-label={t(
        "แบนเนอร์ประชาสัมพันธ์ราชวิทยาลัยเภสัชกรรม",
        "Royal College of Pharmacy announcements",
      )}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
      className="relative w-full overflow-hidden bg-olive-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
    >
      {/* ความสูงคงที่ตามช่วงจอ กว้างเต็มจอเสมอ */}
      <div className="relative h-[440px] w-full overflow-hidden sm:h-[460px] lg:h-[520px] min-[1441px]:h-[560px]">
        {/* Horizontal track: slides move to the left and loop seamlessly */}
        <div
          className={`flex h-full w-full motion-reduce:!transition-none ${TRACK_OFFSETS[pos]} ${animate ? "transition-transform duration-700 ease-in-out" : "transition-none"}`}
          onTransitionEnd={handleTransitionEnd}
        >
          {TRACK.map((slide, tIdx) => {
            const isClone = tIdx === 0 || tIdx === N + 1;
            const idx = (tIdx - 1 + N) % N;
            const isActive = tIdx === pos;
            const tabbable = isActive && !isClone ? 0 : -1;
            const art = (
              <>
                {/* next/image fill ตั้ง width 100% เป็น inline style จึงคุมความกว้างที่กรอบนอก */}
                <div className="absolute inset-0 md:left-auto md:w-[68%]">
                  <Image
                    src={slide.photo}
                    alt=""
                    fill
                    sizes="100vw"
                    priority={tIdx === 1}
                    className={`object-cover ${slide.photoPosition}`}
                  />
                </div>
                <div className={styles.shade} aria-hidden="true" />
                <div className={styles.rays} aria-hidden="true" />
                <div className="relative z-10 flex h-full max-w-[min(860px,100%)] flex-col justify-center px-5 pb-12 text-primary-foreground sm:px-[30px] lg:pl-16 min-[1441px]:pl-20">
                  <div className="mb-4 flex items-center gap-3 lg:mb-7">
                    <Image
                      src="/brand/royal-college/logo-ui.webp"
                      alt=""
                      width={56}
                      height={80}
                      className="h-12 w-auto lg:h-[72px]"
                    />
                    <div className="leading-tight">
                      <p className="text-sm font-semibold sm:text-base lg:text-xl">
                        {t(institutionInfo.nameTh, institutionInfo.nameEn)}
                      </p>
                      <p className="text-[10px] tracking-wide uppercase opacity-90 sm:text-xs">
                        {t(institutionInfo.nameEn, institutionInfo.nameTh)}
                      </p>
                    </div>
                  </div>
                  {slide.tag && (
                    <span className="mb-3 self-start rounded-full bg-olive-190 px-4 py-1 text-sm font-semibold text-olive-800 lg:text-base">
                      {t(...slide.tag)}
                    </span>
                  )}
                  <h2 className="text-3xl leading-tight font-semibold sm:text-4xl lg:text-5xl min-[1441px]:text-[56px]">
                    {t(...slide.title)}
                    <span className="block text-olive-190">
                      {t(...slide.highlight)}
                    </span>
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed opacity-95 sm:text-base lg:mt-5 lg:text-lg">
                    {t(...slide.text)}
                  </p>
                  {slide.chips && (
                    <ul className="mt-4 hidden max-w-2xl flex-wrap gap-2 sm:flex">
                      {slide.chips.map((chip) => (
                        <li
                          key={chip[0]}
                          className="rounded-full border border-primary-foreground/45 bg-primary-foreground/10 px-3 py-1 text-xs lg:text-sm"
                        >
                          {t(...chip)}
                        </li>
                      ))}
                    </ul>
                  )}
                  {slide.href && slide.cta && (
                    <Link
                      href={slide.href}
                      tabIndex={tabbable}
                      className="mt-5 inline-flex items-center gap-2 self-start rounded-xl border-2 border-primary-foreground px-5 py-2 text-sm font-medium transition hover:bg-card hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground lg:mt-7 lg:text-base"
                    >
                      {t(...slide.cta)}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </>
            );

            return (
              <div
                key={`${slide.id}-${tIdx}`}
                role={isClone ? undefined : "group"}
                aria-roledescription={isClone ? undefined : "slide"}
                aria-label={isClone ? undefined : `สไลด์ที่ ${idx + 1} จาก ${N}`}
                aria-hidden={isClone || !isActive}
                className="relative h-full w-full shrink-0"
              >
                {art}
              </div>
            );
          })}
        </div>

        {/* Pagination dots */}
        <div
          className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-foreground/35 px-2 py-1.5 backdrop-blur-sm max-sm:bottom-2.5"
          role="group"
          aria-label={t("เลือกสไลด์แบนเนอร์", "Choose banner slide")}
        >
          {SLIDES.map((s, idx) => {
            const active = idx === current;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setAnimate(true);
                  setPos(idx + 1);
                }}
                aria-label={t(
                  `ไปยังสไลด์ที่ ${idx + 1}: ${s.title[0]}${s.highlight[0]}`,
                  `Go to slide ${idx + 1}: ${s.title[1]} ${s.highlight[1]}`,
                )}
                aria-current={active ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground ${
                  active
                    ? "w-4 bg-primary-foreground"
                    : "w-1.5 bg-primary-foreground/55 hover:bg-primary-foreground/90"
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
