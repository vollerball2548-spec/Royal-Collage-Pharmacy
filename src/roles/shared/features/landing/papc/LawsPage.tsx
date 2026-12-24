"use client";

import { useState, type FormEvent } from "react";
import { ChevronDown, ListFilter, Search } from "lucide-react";

import { LAW_CATEGORIES } from "./data/laws";
import { PAGE_CONTAINER, PageTitle } from "./PageTitle";

// หน้ากฎหมาย — หน้าตาตาม web.pharmacycouncil.org/laws (ย้ายมาจากส่วนกฎหมายในหน้าแรก)
const YEARS = [...new Set(LAW_CATEGORIES.flatMap((c) => c.items.map((item) => item.year)))].sort((a, b) => b - a);
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const FIELD = "h-11 w-full rounded-[14px] border border-border bg-card text-[13px] text-foreground sm:h-[49px] sm:rounded-xl sm:text-[15px]";

function FilterSelect({ name, label, defaultValue, options, className }: {
  name: string;
  label: string;
  defaultValue: string;
  options: { value: string; label: string }[];
  className: string;
}) {
  return (
    <div className={`relative min-w-0 ${className}`}>
      <ListFilter className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 sm:left-4" aria-hidden="true" />
      <select name={name} aria-label={label} defaultValue={defaultValue} className={`${FIELD} ${FOCUS} appearance-none truncate pr-9 pl-9 sm:pl-10`}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" aria-hidden="true" />
    </div>
  );
}

export function LawsPage() {
  const [filter, setFilter] = useState({ category: LAW_CATEGORIES[0].name, year: "", q: "" });
  const [formKey, setFormKey] = useState(0); // เลือกหมวดจากแถบซ้าย = ล้างช่องค้นหา
  const [newestFirst, setNewestFirst] = useState(true);

  const category = LAW_CATEGORIES.find((c) => c.name === filter.category) ?? LAW_CATEGORIES[0];
  const items = category.items.filter(
    (item) =>
      (!filter.year || item.year === Number(filter.year)) && item.title.toLowerCase().includes(filter.q.toLowerCase()),
  );
  const years = YEARS.filter((year) => items.some((item) => item.year === year));
  if (!newestFirst) years.reverse();

  const search = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setFilter({ category: String(f.get("category")), year: String(f.get("year")), q: String(f.get("q")).trim() });
  };

  return (
    <>
      <PageTitle title="กฎหมายที่เกี่ยวข้อง" subtitle="ข้อบังคับ ประกาศ และคำสั่งที่เกี่ยวกับราชวิทยาลัยและวิทยาลัยเฉพาะทาง" />

      <div className={`${PAGE_CONTAINER} pt-6`}>
        <form key={formKey} role="search" aria-label="ค้นหากฎหมาย" onSubmit={search} className="rounded-[18px] bg-surface-container-low p-4 sm:rounded-3xl sm:p-5">
          <h2 className="mb-3.5 text-xl font-semibold text-foreground sm:mb-5 sm:text-2xl">ค้นหากฎหมาย</h2>
          <div className="flex flex-wrap gap-2 sm:gap-3 lg:flex-nowrap">
            <FilterSelect
              name="category"
              label="ประเภทกฎหมาย"
              defaultValue={filter.category}
              options={LAW_CATEGORIES.map((c) => ({ value: c.name, label: c.name }))}
              className="flex-[1_1_40%] lg:w-80 lg:flex-none"
            />
            <FilterSelect
              name="year"
              label="ปีที่ประกาศ"
              defaultValue={filter.year}
              options={[{ value: "", label: "ปีที่ประกาศ" }, ...YEARS.map((y) => ({ value: String(y), label: `พ.ศ. ${y}` }))]}
              className="flex-[1_1_40%] lg:w-44 lg:flex-none"
            />
            <div className="relative min-w-0 flex-[1_1_60%] lg:flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground sm:left-4" aria-hidden="true" />
              <input type="search" name="q" maxLength={100} defaultValue={filter.q} aria-label="ค้นหาจากคำสำคัญ" placeholder="ค้นหาจากคำสำคัญ" className={`${FIELD} ${FOCUS} pr-3 pl-9 sm:pl-10`} />
            </div>
            <button type="submit" className={`h-11 rounded-[14px] bg-brand px-5 text-[15px] font-semibold whitespace-nowrap text-primary-foreground transition hover:bg-olive-800 sm:h-[49px] sm:rounded-xl lg:px-10 ${FOCUS}`}>
              ค้นหา
            </button>
          </div>
        </form>
      </div>

      <div className={`${PAGE_CONTAINER} grid grid-cols-1 gap-6 py-6 sm:grid-cols-[232px_1fr] sm:py-12 min-[90.0625rem]:grid-cols-[300px_1fr] min-[90.0625rem]:gap-12`}>
        <aside className="min-w-0 sm:sticky sm:top-[165px] sm:self-start sm:rounded-3xl sm:bg-surface-container-low sm:p-4">
          <h2 className="mb-2.5 text-[17px] font-semibold text-foreground sm:mb-4 sm:text-lg min-[90.0625rem]:text-xl">ประเภทกฎหมาย</h2>
          <nav aria-label="ประเภทกฎหมาย" className="flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:none] sm:flex-col sm:gap-0 sm:p-0">
            {LAW_CATEGORIES.map((c) => {
              const active = c.name === category.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilter({ category: c.name, year: "", q: "" });
                    setFormKey((k) => k + 1);
                  }}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-left text-[13px] whitespace-nowrap transition sm:rounded-xl sm:border-0 sm:px-5 sm:py-3.5 sm:text-[15px] sm:whitespace-normal min-[90.0625rem]:text-base ${FOCUS} ${
                    active ? "border-olive-200 bg-olive-200 font-semibold text-foreground sm:bg-olive-150" : "border-border text-on-surface-variant hover:bg-olive-50"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </nav>
        </aside>

        <section aria-labelledby="laws-title" className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2 id="laws-title" className="text-[22px] font-semibold text-foreground sm:text-2xl min-[90.0625rem]:text-[28px]">{category.name}</h2>
            <button
              type="button"
              onClick={() => setNewestFirst((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[12.5px] text-on-surface-variant transition hover:border-olive-300 sm:rounded-[10px] sm:px-4 sm:py-2 sm:text-[14.4px] ${FOCUS}`}
            >
              <ListFilter className="hidden size-4 sm:block" aria-hidden="true" />
              ปีที่ประกาศ {newestFirst ? "↓" : "↑"}
              <span className="sr-only">{newestFirst ? " (ใหม่ไปเก่า)" : " (เก่าไปใหม่)"}</span>
            </button>
          </div>
          <p className="mt-2 text-[14.4px] text-muted-foreground min-[90.0625rem]:text-base" aria-live="polite">{items.length} รายการ</p>

          {!items.length && <p className="py-12 text-center text-muted-foreground">ไม่พบกฎหมายที่ค้นหา</p>}
          <div className="mt-6 space-y-6">
            {years.map((year) => (
              <div key={year}>
                <h3 className="mb-2 border-b border-olive-200 pb-2 font-semibold text-brand min-[90.0625rem]:text-lg">พ.ศ. {year}</h3>
                <ul>
                  {items.filter((item) => item.year === year).map((item) => (
                    <li key={item.url} className="border-b border-border/60 last:border-0">
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className={`block py-3 text-[15px] leading-7 text-foreground transition-colors hover:text-brand sm:text-base ${FOCUS}`}>
                        {item.title}
                        <span className="sr-only"> (เปิดในแท็บใหม่)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
