"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Check, ChevronDown, Globe, Menu, X } from "lucide-react";
import { institutionInfo } from "@/roles/shared/data";
import { ENGLISH_ENABLED, useLang, type Lang } from "./LanguageProvider";

interface NavItem {
  label: string;
  labelEn: string;
  href: string;
  external?: boolean;
}

const NAV_LINKS: NavItem[] = [
  { label: "หน้าแรก", labelEn: "Home", href: "/" },
  { label: "วิทยาลัย", labelEn: "Colleges", href: "/#colleges" },
  { label: "งานบริการ", labelEn: "Services", href: "/service" },
  { label: "งานประชุม", labelEn: "Meetings", href: "/meeting" },
  { label: "ข่าวสาร", labelEn: "News", href: "/news" },
  { label: "กฎหมาย", labelEn: "Laws", href: "/laws" },
  { label: "ดาวน์โหลด", labelEn: "Downloads", href: "/announcements" },
  { label: "ติดต่อ", labelEn: "Contact", href: "/contact" },
];

const LOGO_SRC = "/brand/royal-college/logo-ui.webp";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// ตำแหน่งขีดล่าสุด: อยู่นอกคอมโพเนนต์เพราะแต่ละหน้ามี Navbar ของตัวเอง ขีดจึงวิ่งต่อข้ามหน้าได้
let lastUnderline: { left: number; width: number } | null = null;

function ActiveUnderline() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const link = el?.parentElement; // วัดจากปุ่ม ไม่ใช่ตัวขีด เพราะขีดอาจกำลังวิ่งอยู่
    if (!el || !link) return;
    const { left, width } = link.getBoundingClientRect();
    const from = lastUnderline;
    lastUnderline = width ? { left, width } : null;
    // ตำแหน่งเดิม = ไม่ต้องวิ่ง (โหมด dev เรียก effect ซ้ำ ถ้าไม่ข้ามจะทับแอนิเมชันรอบแรก)
    if (!from || !width || from.left === left || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [{ transform: `translateX(${from.left - left}px) scaleX(${from.width / width})` }, { transform: "none" }],
      { duration: 300, easing: "ease-out" }
    );
  }, []);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute right-0 bottom-0 left-0 h-1 origin-left rounded-t bg-brand"
    />
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { lang, setLang, t } = useLang();
  const loginLabel = t("เข้าสู่ระบบ", "Member Login");
  const pathname = usePathname() ?? "";
  const topBandRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef(false);

  // ส่วนของหน้าแรกที่กำลังดูอยู่ (เช่น "#news") — ขีดเมนูเลื่อนตามการเลื่อนหน้า
  const section = useSyncExternalStore(subscribeScroll, currentSection, () => "");

  const isActiveRoute = (item: NavItem) => {
    if (item.external) return false;
    if (item.href.startsWith("/#")) return pathname === "/" && section === item.href.slice(1);
    return item.href === "/"
      ? pathname === "/" && !(section && NAV_LINKS.some((link) => link.href === `/${section}`))
      : pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  // ลิงก์ส่วนในหน้าแรกใช้ <a> ปกติ เพื่อให้เบราว์เซอร์เลื่อนไปและยิง hashchange ให้ขีดเมนูย้ายตาม
  const navLink = (
    item: NavItem,
    className: string,
    children: ReactNode,
    onNavigate?: () => void
  ) => {
    const active = isActiveRoute(item);
    if (item.href.startsWith("/#")) {
      return (
        <a
          key={item.href}
          href={item.href}
          aria-current={active ? "location" : undefined}
          onClick={onNavigate}
          className={className}
        >
          {children}
        </a>
      );
    }
    const goHome = (e: MouseEvent) => {
      onNavigate?.();
      if (item.href !== "/" || pathname !== "/") return;
      e.preventDefault();
      window.history.pushState(null, "", "/");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        onClick={goHome}
        className={className}
      >
        {children}
      </Link>
    );
  };

  useEffect(() => {
    if (!open) return;

    const dialogEl = dialogRef.current;
    const targets = new Set<HTMLElement>();
    if (topBandRef.current) targets.add(topBandRef.current);
    document.querySelectorAll<HTMLElement>("main, footer").forEach((el) => {
      if (!dialogEl || (!dialogEl.contains(el) && !el.contains(dialogEl))) {
        targets.add(el);
      }
    });

    const saved = Array.from(targets).map((el) => ({
      el,
      inert: el.inert,
      ariaHidden: el.getAttribute("aria-hidden"),
    }));

    saved.forEach(({ el }) => {
      el.inert = true;
      el.setAttribute("aria-hidden", "true");
    });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        restoreFocusRef.current = true;
        setOpen(false);
        return;
      }

      if (e.key === "Tab" && dialogEl) {
        const focusables = Array.from(
          dialogEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !dialogEl.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogEl.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      saved.forEach(({ el, inert, ariaHidden }) => {
        el.inert = inert;
        if (ariaHidden === null) {
          el.removeAttribute("aria-hidden");
        } else {
          el.setAttribute("aria-hidden", ariaHidden);
        }
      });
      if (restoreFocusRef.current) {
        restoreFocusRef.current = false;
        toggleBtnRef.current?.focus();
      }
    };
  }, [open]);

  const closeMenuAndRestoreFocus = () => {
    restoreFocusRef.current = true;
    setOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* แถบบน: สูง 72 / 67 / 96px (มือถือ / แท็บเล็ต / จอกว้าง) ตาม web.pharmacycouncil.org */}
      <div ref={topBandRef} className="w-full bg-brand text-primary-foreground">
        <div className="flex h-[72px] w-full items-center justify-between gap-2.5 px-4 sm:h-[67px] sm:gap-4 sm:px-[30px] lg:h-24 lg:px-16">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
          >
            {/* ตรามีขอบขาวในตัว วางบนแถบได้เลย */}
            <Image
              src={LOGO_SRC}
              alt="ตราราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย"
              width={50}
              height={72}
              className="h-12 w-auto shrink-0 lg:h-[72px]"
              priority
            />
            <div className="min-w-0">
              <h1 className="truncate text-lg leading-7 font-semibold text-primary-foreground lg:text-2xl lg:leading-8">
                {t(institutionInfo.nameTh, institutionInfo.nameEn)}
              </h1>
              <p className="truncate text-xs leading-4 text-primary-foreground lg:text-sm lg:leading-5">
                {t(institutionInfo.nameEn, institutionInfo.nameTh)}
              </p>
            </div>
          </Link>

          <div className="ml-auto flex shrink-0 items-center gap-3 sm:gap-6">
            {/* มือถือ: ปุ่มภาษาอยู่ในเมนูเต็มจอ */}
            <div className="hidden sm:block">
              <LanguageMenu lang={lang} onChange={setLang} />
            </div>
            {/* ปิดปุ่มเข้าสู่ระบบไว้ก่อน (มี 2 จุด: ตรงนี้กับเมนูมือถือ): เปิดคืนด้วย <Link href="/login"> */}
            <button
              type="button"
              disabled
              className="hidden shrink-0 cursor-not-allowed items-center whitespace-nowrap rounded-xl border-2 border-primary-foreground px-3 py-1.5 text-[13px] font-medium text-primary-foreground sm:inline-flex lg:h-[46px] lg:px-5 lg:text-base"
            >
              {loginLabel}
            </button>

            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-primary-foreground transition hover:bg-card/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground sm:hidden"
              aria-label={open ? t("ปิดเมนู", "Close menu") : t("เปิดเมนู", "Open menu")}
              aria-expanded={open}
              aria-controls="mobile-nav-menu"
            >
              {open ? (
                <X className="size-7" aria-hidden="true" />
              ) : (
                <Menu className="size-7" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* แถบเมนูขาว: แท็บเล็ตกระจายเต็มแถว สูง 43px / จอกว้างชิดซ้าย สูง 53px */}
      <nav
        aria-label="เมนูหลัก"
        className="hidden w-full border-b border-secondary bg-card px-[30px] sm:block lg:px-16"
      >
        <div className="flex w-full items-center justify-between lg:justify-start lg:gap-2">
          {NAV_LINKS.map((item) => {
            const active = isActiveRoute(item);
            const itemClass = `relative inline-flex items-center gap-1 whitespace-nowrap px-[3.2px] py-[11.2px] text-[14px] leading-[1.5] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand lg:px-3 lg:py-[15.5px] ${
              active ? "text-brand" : "text-on-surface-variant hover:text-brand"
            }`;

            if (item.external) {
              return (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={itemClass}
                >
                  <span>{t(item.label, item.labelEn)}</span>
                  <span className="sr-only"> (เปิดในแท็บใหม่)</span>
                </a>
              );
            }

            return navLink(
              item,
              itemClass,
              <>
                <span>{t(item.label, item.labelEn)}</span>
                {active && <ActiveUnderline />}
              </>
            );
          })}
        </div>
      </nav>

      {/* Mobile full-screen overlay menu matching reference (<=640px) with focus trap & inert background */}
      {open && (
        <div
          ref={dialogRef}
          id="mobile-nav-menu"
          role="dialog"
          aria-modal="true"
          aria-label="เมนูนำทางมือถือ"
          className="fixed inset-0 z-[1300] flex flex-col overflow-y-auto bg-brand px-5 pt-3 pb-6 text-primary-foreground sm:hidden"
        >
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="mr-auto flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
            >
              <Image
                src={LOGO_SRC}
                alt="ตราราชวิทยาลัยเภสัชกรรม"
                width={33}
                height={48}
                className="h-12 w-auto shrink-0"
              />
              <span className="min-w-0">
                <span className="block truncate text-base font-semibold text-primary-foreground">
                  {t(institutionInfo.nameTh, institutionInfo.nameEn)}
                </span>
                <span className="block truncate text-xs text-primary-foreground">
                  {t(institutionInfo.nameEn, institutionInfo.nameTh)}
                </span>
              </span>
            </Link>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeMenuAndRestoreFocus}
              aria-label="ปิดเมนู"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-primary-foreground transition hover:bg-card/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            disabled
            className="mt-5 flex shrink-0 cursor-not-allowed items-center justify-center rounded-xl border border-primary-foreground px-4 py-[13.6px] text-base font-medium text-primary-foreground"
          >
            {loginLabel}
          </button>

          <nav aria-label="เมนูมือถือ" className="mt-5 flex flex-col">
            {NAV_LINKS.map((item) => {
              const active = isActiveRoute(item);
              const linkClass = `flex items-center justify-between border-b border-primary-foreground/45 py-[15.2px] text-[1.2rem] text-primary-foreground transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground ${
                active ? "font-semibold" : "font-medium"
              }`;

              if (item.external) {
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className={linkClass}
                  >
                    <span>{t(item.label, item.labelEn)}</span>
                    <span className="sr-only"> (เปิดในแท็บใหม่)</span>
                  </a>
                );
              }

              return navLink(item, linkClass, <span>{t(item.label, item.labelEn)}</span>, () =>
                setOpen(false)
              );
            })}
          </nav>

          <div className="mt-4 self-end">
            <LanguageMenu lang={lang} onChange={setLang} />
          </div>
        </div>
      )}
    </header>
  );
}

const LANGS: { code: Lang; name: string; sub: string; short: string }[] = [
  { code: "th", name: "ภาษาไทย", sub: "Thai", short: "TH" },
  ...(ENGLISH_ENABLED ? [{ code: "en" as const, name: "English", sub: "อังกฤษ", short: "EN" }] : []),
];

// ปุ่มเลือกภาษาแบบดรอปดาวน์ ขนาดตาม pharmacycouncildemo.vercel.app
function LanguageMenu({ lang, onChange }: { lang: Lang; onChange: (lang: Lang) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={lang === "th" ? "เลือกภาษา (ภาษาไทย)" : "Choose language (English)"}
        className="inline-flex h-8 items-center gap-1.5 rounded px-2 py-1 text-base font-semibold text-primary-foreground transition hover:bg-card/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
      >
        <Globe className="size-5" strokeWidth={1.75} aria-hidden="true" />
        {lang.toUpperCase()}
        <ChevronDown
          className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="absolute top-full right-0 z-[60] mt-3 w-[180px] max-sm:top-auto max-sm:bottom-full max-sm:mb-2 rounded-xl bg-card p-2 shadow-landing-card-hover">
          {LANGS.map((item) => {
            const active = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onChange(item.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-left text-[0.9rem] transition focus-visible:outline-2 focus-visible:outline-brand ${
                  active
                    ? "bg-olive-150 text-brand"
                    : "text-on-surface-variant hover:bg-surface-container-low"
                }`}
              >
                <span className="flex flex-col leading-snug">
                  <span className="font-medium">{item.name}</span>
                  <span className="text-xs opacity-80">{item.sub}</span>
                </span>
                {active ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <span className="text-xs">{item.short}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// กิจกรรมกับข่าวมีหน้าแยก เลื่อนถึงแล้วขีดกลับไปที่ "หน้าแรก" (กันขีดค้างที่ "วิทยาลัย")
const SECTION_HREFS = [
  "#meetings",
  "#news",
  ...NAV_LINKS.filter((link) => link.href.startsWith("/#")).map((link) => link.href.slice(1)),
];

// ส่วนล่างสุดที่หัวของมันเลื่อนผ่านเส้น 30% ของจอแล้ว; เลื่อนจนสุดหน้า = ส่วนสุดท้าย
function currentSection() {
  const line = Math.max(window.innerHeight * 0.3, 160); // จอเตี้ย: เส้นต้องอยู่ใต้แถบหัวที่สูง 149px
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  let current = "";
  let currentTop = -Infinity;
  for (const href of SECTION_HREFS) {
    const top = document.querySelector(href)?.getBoundingClientRect().top;
    if (top === undefined || (top > line && !atBottom) || top <= currentTop) continue;
    current = href;
    currentTop = top;
  }
  return current;
}

function subscribeScroll(onChange: () => void) {
  const events = ["scroll", "resize", "hashchange", "popstate"] as const;
  events.forEach((name) => window.addEventListener(name, onChange, { passive: true }));
  return () => events.forEach((name) => window.removeEventListener(name, onChange));
}
