"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { activeMemberNavItem, activeMemberPage } from "./member-nav";

/** แท็บสลับหน้าภายในหมวดเมนูเดียวกัน (แสดงเฉพาะหมวดที่มีมากกว่าหนึ่งหน้า) */
export default function MemberSectionTabs() {
  const pathname = usePathname();
  const item = activeMemberNavItem(pathname);
  if (!item || item.hideTabs || item.pages.length < 2) return null;
  const current = activeMemberPage(item, pathname);
  return (
    <nav aria-label={`หน้าในหมวด ${item.label}`} className="-ml-2 mb-4 bg-card shadow-sm">
      {/* แถบเมนูแบบเว็บไซต์: พื้นขาว ขีดเส้นใต้เฉพาะเมนูที่เปิดอยู่ กว้างเท่าแถบบน (main มี px-2) · จอแคบให้ขึ้นบรรทัดใหม่แทนแถบเลื่อน */}
      <ul className="mx-auto flex max-w-7xl flex-wrap gap-x-2 px-4 md:px-6">
        {item.pages.map((page) => {
          const active = page === current;
          return (
            <li key={page.href}>
              <Link
                href={page.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center border-b-4 px-4 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  active ? "border-brand font-semibold text-brand" : "border-transparent text-foreground hover:text-brand",
                )}
              >
                {page.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
