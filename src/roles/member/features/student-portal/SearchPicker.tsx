"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Icon } from "./StudentUI";

export interface PickerItem {
  id: string;
  code?: string;
  title: string;
  subtitle?: string;
}

/** ค้นหาจากชื่อหรือรหัส (ไม่สนตัวพิมพ์/ช่องว่าง) */
export function matchesQuery(item: PickerItem, query: string) {
  const q = query.replace(/\s+/g, "").toLowerCase();
  return !q || `${item.code ?? ""}${item.title}${item.subtitle ?? ""}`.replace(/\s+/g, "").toLowerCase().includes(q);
}

/** รายการเลือกแบบค้นหาได้ แสดงรหัสหน้าชื่อ */
export function SearchPicker({ id, label, placeholder, items, value, onChange }: {
  id: string;
  label: string;
  placeholder: string;
  items: readonly PickerItem[];
  value?: string;
  onChange: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const shown = items.filter((item) => matchesQuery(item, query));
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-muted-foreground" />
        <Input id={id} type="search" className="h-11 pl-10" placeholder={placeholder} value={query} onChange={(event) => setQuery(event.target.value)} aria-controls={`${id}-list`} />
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">พบ {shown.length} จาก {items.length} รายการ</p>
      <ul id={`${id}-list`} aria-label={label} className="max-h-80 divide-y divide-border overflow-y-auto rounded-xl border border-border">
        {shown.map((item) => {
          const selected = item.id === value;
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(item.id)}
                className={cn("flex w-full items-start gap-3 px-4 py-3 text-left text-sm hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", selected && "bg-brand-soft/50")}
              >
                <span className="w-28 shrink-0 font-mono text-xs font-semibold text-primary">{item.code || "—"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{item.title}</span>
                  {item.subtitle ? <span className="block text-xs text-muted-foreground">{item.subtitle}</span> : null}
                </span>
                {selected ? <Icon name="check_circle" className="shrink-0 text-xl text-primary" /> : null}
              </button>
            </li>
          );
        })}
        {shown.length === 0 ? <li className="px-4 py-6 text-center text-sm text-muted-foreground">ไม่พบหลักสูตรที่ตรงกับคำค้น</li> : null}
      </ul>
    </div>
  );
}

/** ขั้นตอนการสมัคร 1–2–3 ใช้ร่วมกันทั้งหน้าเลือกหลักสูตรและหน้าใบสมัคร */
export const APPLY_STEPS = ["เลือกหลักสูตร", "กรอกใบสมัคร", "ชำระเงิน"] as const;

/** current = 1–3 = ขั้นที่กำลังทำ · 4 = ชำระแล้ว รอระบบตรวจสอบ */
export function ApplySteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <nav aria-label="ขั้นตอนการสมัคร">
      <ol className="grid gap-2 sm:grid-cols-4">
        {[...APPLY_STEPS, "รอระบบตรวจสอบ (ไม่เกิน 7 วัน)"].map((label, index) => {
          const number = index + 1;
          const state = number < current ? "done" : number === current ? "current" : "todo";
          return (
            <li
              key={label}
              aria-current={state === "current" ? "step" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm",
                state === "done" && "border-success-border bg-success-soft text-success-on-soft",
                state === "current" && "border-primary bg-brand-soft/50 font-semibold text-foreground",
                state === "todo" && "border-border bg-card text-muted-foreground",
              )}
            >
              <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold", state === "current" ? "border-primary bg-primary text-primary-foreground" : "border-current")}>
                {state === "done" ? <Icon name="check" className="text-base" /> : number}
              </span>
              {label}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
