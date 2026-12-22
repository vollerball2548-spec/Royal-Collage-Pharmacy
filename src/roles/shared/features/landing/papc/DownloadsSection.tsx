"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, FileText, LayoutGrid, ListFilter, Search } from "lucide-react";
import { attachmentStorage } from "@/data/attachments/attachment-store";
import { ANNOUNCEMENT_CATEGORIES, type Announcement, type AnnouncementAttachment } from "@/domain/announcements";
import { usePublicAnnouncements } from "@/roles/shared/features/announcements/use-announcements";
import styles from "./DownloadsSection.module.css";

// หน้าดาวน์โหลด — หน้าตาตาม papc-pharmacy-web.vercel.app/announcements
// (ช่องค้นหา + แถบประเภทด้านซ้าย + รายการแยกตามปี) ข้อมูลจากระบบประกาศของราชวิทยาลัย (หลังบ้านเพิ่มได้)

const ALL = "all";
const buddhistYear = (iso: string) => new Date(iso).getFullYear() + 543;

// ไฟล์จากหลังบ้านเก็บใน attachment store (มีแค่ ref) — เปิดเป็น blob ในแท็บใหม่
async function openAttachment(attachment: AnnouncementAttachment) {
  if (attachment.url) {
    window.open(attachment.url, "_blank", "noopener");
    return;
  }
  if (!attachment.ref) throw new Error("ไม่พบไฟล์แนบของประกาศ");
  const url = URL.createObjectURL(await attachmentStorage.get(attachment.ref));
  window.open(url, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

interface DropdownProps {
  label: string;
  icon: React.ReactNode;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}

function Dropdown({ label, icon, options, value, onChange }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={styles.dropdown} ref={ref}>
      <button
        type="button"
        className={styles.dropdownBtn}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {icon}
        <span>{label}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <ul className={styles.dropdownMenu}>
          {options.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                className={`${styles.dropdownItem} ${o.value === value ? styles.dropdownItemActive : ""}`}
                aria-pressed={o.value === value}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
              >
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function DownloadsSection() {
  const { announcements, isReady, error } = usePublicAnnouncements();
  const [openError, setOpenError] = useState("");
  const [category, setCategory] = useState(ALL);
  const [year, setYear] = useState(ALL);
  const [draft, setDraft] = useState("");
  const [keyword, setKeyword] = useState("");
  const [newestFirst, setNewestFirst] = useState(true);

  const { title, total, groups } = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const items = announcements.filter(
      (i) =>
        (category === ALL || i.category === category) &&
        (year === ALL || String(buddhistYear(i.publishedAt)) === year) &&
        (!q || `${i.title} ${i.summary}`.toLowerCase().includes(q)),
    );
    const map = new Map<number, Announcement[]>();
    for (const i of items) map.set(buddhistYear(i.publishedAt), [...(map.get(buddhistYear(i.publishedAt)) ?? []), i]);
    const keys = [...map.keys()].sort((a, b) => (newestFirst ? b - a : a - b));
    return {
      title: category === ALL ? "เอกสารทั้งหมด" : ANNOUNCEMENT_CATEGORIES.find((c) => c.id === category)?.label ?? category,
      total: items.length,
      groups: keys.map((k) => ({ key: k, items: map.get(k)! })),
    };
  }, [announcements, category, year, keyword, newestFirst]);

  const years = [...new Set(announcements.map((i) => buddhistYear(i.publishedAt)))].sort((a, b) => b - a);

  const categoryOptions = [
    { value: ALL, label: "ทั้งหมด" },
    ...ANNOUNCEMENT_CATEGORIES.map((c) => ({ value: c.id, label: c.label })),
  ];
  const yearOptions = [{ value: ALL, label: "ทุกปี" }, ...years.map((y) => ({ value: String(y), label: `พ.ศ. ${y}` }))];

  return (
    <section className={styles.section} aria-labelledby="downloads-heading">
      <div className={styles.searchSection}>
        <div className={styles.searchContainer}>
          <form
            className={styles.searchWrapper}
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setKeyword(draft);
            }}
          >
            <h1 id="downloads-heading" className={styles.searchTitle}>
              ค้นหาเอกสารดาวน์โหลด
            </h1>
            <div className={styles.searchRow}>
              <Dropdown
                label={categoryOptions.find((o) => o.value === category)?.label ?? "ทั้งหมด"}
                icon={<LayoutGrid size={18} aria-hidden="true" />}
                options={categoryOptions}
                value={category}
                onChange={setCategory}
              />
              <Dropdown
                label={year === ALL ? "ปีที่ประกาศ" : `พ.ศ. ${year}`}
                icon={<CalendarDays size={18} aria-hidden="true" />}
                options={yearOptions}
                value={year}
                onChange={setYear}
              />
              <label className={styles.inputWrap}>
                <Search size={18} className={styles.inputIcon} aria-hidden="true" />
                <span className="sr-only">คำค้นหา</span>
                <input
                  type="search"
                  placeholder="ค้นหาจาก Keywords"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </label>
              <button type="submit" className={styles.searchBtn}>
                ค้นหา
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className={styles.layoutContainer}>
        <aside className={styles.sidebar}>
          <h2 className={styles.sidebarTitle}>ประเภทเอกสาร</h2>
          <nav className={styles.sidebarNav} aria-label="ประเภทเอกสาร">
            {categoryOptions.map((o) => (
              <button
                key={o.value}
                type="button"
                className={`${styles.sidebarLink} ${category === o.value ? styles.sidebarLinkActive : ""}`}
                aria-pressed={category === o.value}
                onClick={() => setCategory(o.value)}
              >
                {o.label}
              </button>
            ))}
          </nav>
        </aside>

        <div className={styles.listWrapper}>
          <div className={styles.listHeader}>
            <h2 className={styles.listTitle}>{title}</h2>
            <button type="button" className={styles.yearSort} onClick={() => setNewestFirst((v) => !v)}>
              <ListFilter size={16} aria-hidden="true" />
              ปีที่ประกาศ {newestFirst ? "↓" : "↑"}
              <span className="sr-only">{newestFirst ? " (ใหม่ไปเก่า)" : " (เก่าไปใหม่)"}</span>
            </button>
          </div>
          <p className={styles.listLabel} aria-live="polite">
            <span className={styles.listCount}>{total} </span>รายการ
          </p>

          {openError && <p role="alert" className={styles.emptyState}>{openError}</p>}
          {!isReady ? (
            <p className={styles.emptyState}>กำลังโหลดเอกสาร...</p>
          ) : error ? (
            <p role="alert" className={styles.emptyState}>{error}</p>
          ) : total === 0 ? (
            <p className={styles.emptyState}>ไม่พบเอกสารที่ค้นหา</p>
          ) : (
            <div className={styles.list}>
              {groups.map((g) => (
                <div key={g.key} className={styles.yearGroup}>
                  <div className={styles.yearHeading}>พ.ศ. {g.key}</div>
                  {g.items.map((item) => (
                    <div key={item.id} className={styles.item}>
                      <FileText size={18} className={styles.pdfIcon} aria-hidden="true" />
                      {item.attachment ? (
                        <button
                          type="button"
                          className={styles.itemLink}
                          onClick={() => {
                            setOpenError("");
                            openAttachment(item.attachment!).catch((e: unknown) =>
                              setOpenError(e instanceof Error ? e.message : "เปิดไฟล์ไม่สำเร็จ"),
                            );
                          }}
                        >
                          {item.title}
                          <span className="sr-only"> (เปิดไฟล์ในแท็บใหม่)</span>
                        </button>
                      ) : (
                        <span className={styles.itemLink}>{item.title}</span>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
