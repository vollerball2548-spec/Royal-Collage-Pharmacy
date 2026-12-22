"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Check, ChevronDown, Globe, LogIn, Menu, X } from "lucide-react";
import { institutionInfo } from "@/roles/shared/data";
import { useLang, type Lang } from "./LanguageProvider";

interface NavItem {
  label: string;
  labelEn: string;
  href: string;
  external?: boolean;
}

const NAV_LINKS: NavItem[] = [
  { label: "หน้าหลัก", labelEn: "Home", href: "/" },
  // หน้า งานบริการ/ข่าวสาร/ฝึกอบรม ยังไม่มีแยก จึงเลื่อนไปยังส่วนนั้นในหน้าหลัก
  { label: "งานบริการ", labelEn: "Services", href: "/#e-service" },
  { label: "ข่าวสาร", labelEn: "News", href: "/#news" },
  { label: "ฝึกอบรม", labelEn: "Training", href: "/#meetings" },
  { label: "ดาวน์โหลด", labelEn: "Downloads", href: "/announcements" },
  { label: "ติดต่อ", labelEn: "Contact", href: "/contact" },
];

const LOGIN_URL = "/login";
const LOGO_SRC = "/brand/royal-college/logo-ui.webp";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { lang, setLang, t } = useLang();
  const loginLabel = t("เข้าสู่ระบบสมาชิก", "Member Login");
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
    if (item.href.startsWith("/#"))
      return pathname === "/" && section === item.href.slice(1);
    return item.href === "/"
      ? pathname === "/" && !section
      : pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  // ลิงก์ส่วนในหน้าแรกใช้ <a> ปกติ เพื่อให้เบราว์เซอร์เลื่อนไปและยิง hashchange ให้ขีดเมนูย้ายตาม
  const navLink = (
    item: NavItem,
    className: string,
    children: ReactNode,
    onNavigate?: () => void,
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
          dialogEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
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
    <header className="sticky top-0 z-50 w-full sm:contents">
      {/* Top solid olive band (unchanged structure) */}
      <div ref={topBandRef} className="w-full bg-brand text-primary-foreground">
        <div className="flex min-h-[82px] w-full items-center justify-between gap-2.5 px-4 py-3 sm:gap-4 sm:px-[30px] min-[1441px]:px-16!">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground sm:gap-4"
          >
            {/* ตรามีขอบขาวในตัว วางบนแถบได้เลย ขนาด 40×58 ตามตราใน pharmacycouncildemo */}
            <Image
              src={LOGO_SRC}
              alt="ตราราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย"
              width={40}
              height={58}
              className="h-12 w-auto shrink-0 sm:h-[58px]"
              priority
            />
            <div className="min-w-0">
              <h1 className="truncate text-base leading-tight font-semibold text-primary-foreground sm:text-xl min-[1441px]:text-2xl! min-[1441px]:leading-[30px]!">
                {t(institutionInfo.nameTh, institutionInfo.nameEn)}
              </h1>
              <p className="truncate text-[11px] leading-tight text-primary-foreground uppercase sm:text-xs min-[1441px]:text-sm! min-[1441px]:leading-[21px]!">
                {t(institutionInfo.nameEn, institutionInfo.nameTh)}
              </p>
            </div>
          </Link>

          <div className="ml-auto flex shrink-0 items-center gap-3 sm:gap-6">
            <LanguageMenu lang={lang} onChange={setLang} />
            {/* Login button — size per pharmacy-web-olive reference (44px tall, 2px white border, radius 12px) */}
            <Link
              href={LOGIN_URL}
              className="hidden shrink-0 items-center whitespace-nowrap rounded-xl border-2 border-primary-foreground px-5 py-2 text-base font-medium text-primary-foreground shadow-landing-button transition hover:bg-card hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground sm:inline-flex"
            >
              {loginLabel}
            </Link>

            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary-foreground/40 text-primary-foreground transition hover:bg-card/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground sm:hidden"
              aria-label={
                open ? t("ปิดเมนู", "Close menu") : t("เปิดเมนู", "Open menu")
              }
              aria-expanded={open}
              aria-controls="mobile-nav-menu"
            >
              {open ? (
                <X className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Menu className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Desktop/Tablet white menu bar matching reference CSS rules per breakpoint:
          641–1440px: px-[30px], justify-between gap-0, item padding 11.2px 3.2px (bar 60.4px)
          >=1441px:   px-16 (64px), justify-start gap-2 (8px), item padding 12px (bar 62px) */}
      <nav
        aria-label="เมนูหลัก"
        className="sticky top-0 z-50 hidden w-full border-b border-secondary bg-card px-[30px] sm:block min-[1441px]:px-16!"
      >
        <div className="flex w-full items-center justify-between gap-0 py-2 min-[1441px]:justify-start min-[1441px]:gap-2">
          {NAV_LINKS.map((item) => {
            const active = isActiveRoute(item);
            const itemClass = `relative inline-flex items-center gap-1 whitespace-nowrap px-[3.2px] py-[11.2px] text-[14px] leading-[1.5] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand min-[1441px]:p-3 ${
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
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-1 rounded-t bg-brand"
                  />
                )}
              </>,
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
              className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
            >
              <Image
                src={LOGO_SRC}
                alt="ตราราชวิทยาลัยเภสัชกรรม"
                width={28}
                height={40}
                className="h-10 w-auto shrink-0"
              />
              <span className="truncate text-base font-semibold text-primary-foreground">
                {t(institutionInfo.nameTh, institutionInfo.nameEn)}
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

          <nav aria-label="เมนูมือถือ" className="mt-3 flex flex-col">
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

              return navLink(
                item,
                linkClass,
                <span>{t(item.label, item.labelEn)}</span>,
                () => setOpen(false),
              );
            })}
          </nav>

          <Link
            href={LOGIN_URL}
            onClick={() => setOpen(false)}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-primary-foreground px-5 py-2.5 text-base font-medium text-primary-foreground transition hover:bg-card hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
          >
            <LogIn className="h-5 w-5" aria-hidden="true" />
            {loginLabel}
          </Link>
        </div>
      )}
    </header>
  );
}

const LANGS: { code: Lang; name: string; sub: string; short: string }[] = [
  { code: "th", name: "ภาษาไทย", sub: "Thai", short: "TH" },
  { code: "en", name: "English", sub: "อังกฤษ", short: "EN" },
];

// ปุ่มเลือกภาษาแบบดรอปดาวน์ ขนาดตาม pharmacycouncildemo.vercel.app
function LanguageMenu({
  lang,
  onChange,
}: {
  lang: Lang;
  onChange: (lang: Lang) => void;
}) {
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
        aria-label={
          lang === "th" ? "เลือกภาษา (ภาษาไทย)" : "Choose language (English)"
        }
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
        <div className="absolute top-full right-0 z-[60] mt-3 w-[180px] rounded-xl bg-card p-2 shadow-landing-card-hover">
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

const SECTION_HREFS = NAV_LINKS.filter((link) => link.href.startsWith("/#")).map((link) => link.href.slice(1));

// ส่วนล่างสุดที่หัวของมันเลื่อนผ่านเส้น 30% ของจอแล้ว; เลื่อนจนสุดหน้า = ส่วนสุดท้าย
function currentSection() {
  const line = window.innerHeight * 0.3;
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
