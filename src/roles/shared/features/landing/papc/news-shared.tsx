"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import type { Announcement, AnnouncementAttachment, AnnouncementCategory } from "@/domain/announcements";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useAnnouncementImageSrc } from "@/roles/shared/features/announcements/announcement-files";

const DAY_MS = 86_400_000;
const NEW_DAYS = 30; // ประกาศภายใน 30 วันนับเป็น "ใหม่"

// ประกาศที่ไม่มีรูปจากหลังบ้าน ใช้รูปตามหมวด
const FALLBACK_IMAGE: Record<AnnouncementCategory, string> = {
  recruitment: "/images/highlight/highlight1.png",
  exam_eligibility: "/images/highlight/highlight2.png",
  exam_results: "/images/highlight/highlight3.png",
  training_certification: "/images/highlight/highlight4.png",
  downloads: "/images/highlight/highlight5.png",
  news: "/images/highlight/highlight6.png",
  events: "/images/highlight/highlight6.png",
  knowledge: "/images/highlight/highlight6.png",
};

export const newsHref = (item: Announcement) => `/news/${encodeURIComponent(item.slug ?? item.id)}`;

/** เรียงจากวันที่ประกาศล่าสุด */
export const byLatest = (items: readonly Announcement[]) =>
  [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

export const formatThaiDate = (iso: string, month: "short" | "long" = "short") =>
  new Date(iso).toLocaleDateString("th-TH", { day: "numeric", month, year: "numeric", timeZone: "Asia/Bangkok" });

// "วันนี้" อ่านในเบราว์เซอร์ (หน้า build เป็น static ถ้าคำนวณตอน build ป้าย NEW จะค้าง); ค่าเป็นเลขวัน จึงคงที่ทั้งวัน
const subscribeNone = () => () => {};
export const useToday = () =>
  useSyncExternalStore(subscribeNone, () => Math.floor(Date.now() / DAY_MS), () => null);

export const isNew = (iso: string, today: number | null) => {
  if (today === null) return false;
  const age = today - Math.floor(Date.parse(iso) / DAY_MS);
  return age >= 0 && age <= NEW_DAYS;
};

export function NewBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`rounded-md bg-red-600 px-2.5 py-1 text-xs font-bold tracking-wide text-white shadow-sm ${className}`}>
      NEW
    </span>
  );
}

/** เส้นทางหน้า: หน้าแรก > ข่าวสาร (> ชื่อข่าว) */
export function NewsBreadcrumb({ article }: { article?: string }) {
  return (
    <Breadcrumb className="mb-4">
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem className="shrink-0"><BreadcrumbLink asChild><Link href="/">หน้าแรก</Link></BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator />
        {article ? (
          <>
            <BreadcrumbItem className="shrink-0"><BreadcrumbLink asChild><Link href="/news">ข่าวสาร</Link></BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0"><BreadcrumbPage className="truncate">{article}</BreadcrumbPage></BreadcrumbItem>
          </>
        ) : (
          <BreadcrumbItem><BreadcrumbPage>ข่าวสาร</BreadcrumbPage></BreadcrumbItem>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/** รูปประกาศ: รูปจากหลังบ้าน (url หรือไฟล์ที่อัปโหลด) ถ้าไม่มีใช้รูปตามหมวด */
export function NewsImage({
  news,
  image = news.image,
  sizes,
  className = "object-cover",
  fallback = true,
  priority = false,
}: {
  news: Announcement;
  image?: AnnouncementAttachment;
  sizes: string;
  className?: string;
  fallback?: boolean;
  priority?: boolean;
}) {
  const uploaded = useAnnouncementImageSrc(image);
  const src = uploaded ?? (fallback ? FALLBACK_IMAGE[news.category] : undefined);
  if (!src) return null;
  return (
    <Image
      src={src}
      alt={image?.name && image !== news.image ? `${news.title} (${image.name})` : news.title}
      fill
      preload={priority}
      unoptimized={src.startsWith("blob:")}
      sizes={sizes}
      className={className}
    />
  );
}
