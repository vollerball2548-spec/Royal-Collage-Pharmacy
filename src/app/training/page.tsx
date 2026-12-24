import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { institutionInfo } from "@/roles/shared/data";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";
import { PAGE_CONTAINER, PageTitle } from "@/roles/shared/features/landing/papc/PageTitle";

export const metadata: Metadata = {
  title: `ฝึกอบรม | ${institutionInfo.nameTh}`,
  description: `ข้อมูลวิทยาลัยในกำกับ ประกาศ และเอกสารการฝึกอบรมของ${institutionInfo.nameTh}`,
};

const TRAINING_LINKS = [
  {
    title: "วิทยาลัยในกำกับ",
    description: "ดูรายชื่อวิทยาลัยเฉพาะทางของราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย",
    href: "/#colleges",
  },
  {
    title: "เอกสารดาวน์โหลด",
    description: "ดูเอกสารและแบบฟอร์มที่เผยแพร่บนเว็บไซต์ราชวิทยาลัย",
    href: "/announcements",
  },
  {
    title: "ประกาศทางการของราชวิทยาลัย",
    description: "ติดตามประกาศเกี่ยวกับการฝึกอบรมและประกาศอื่น ๆ จากหน้าราชวิทยาลัยบนเว็บไซต์สภาเภสัชกรรม",
    href: "https://pharmacycouncil.org/index.php?option=content&menuid=113",
    external: true,
  },
];

export default function TrainingPage() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-surface-container-low text-secondary-foreground antialiased">
        <Navbar />
        <main className="flex-1 bg-card">
          <PageTitle title="ฝึกอบรม" subtitle="ดูข้อมูลวิทยาลัยในกำกับและติดตามประกาศทางการเกี่ยวกับการฝึกอบรม" />
          <ul className={`${PAGE_CONTAINER} grid gap-4 py-8 sm:grid-cols-2 sm:pb-16 xl:grid-cols-3`}>
            {TRAINING_LINKS.map(({ title, description, href, external }) => {
              const Icon = external ? ArrowUpRight : ArrowRight;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                    className="group flex h-full items-start gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:p-6"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-foreground group-hover:text-brand">{title}</span>
                      <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">{description}</span>
                      {external && <span className="sr-only"> (เปิดในแท็บใหม่)</span>}
                    </span>
                    <Icon className="size-5 shrink-0 text-brand" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}
