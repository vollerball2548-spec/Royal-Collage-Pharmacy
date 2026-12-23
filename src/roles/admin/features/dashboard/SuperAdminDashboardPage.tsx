"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { announcementCategoryLabel } from "@/domain/announcements";
import { PageShell } from "@/roles/shared/components/layout/PageShell";
import { useAuditLog } from "@/roles/shared/features/audit";
import { usePublicAnnouncements } from "@/roles/shared/features/announcements/use-announcements";
import { byLatest, formatThaiDate, isNew, newsHref, useToday } from "@/roles/shared/features/landing/papc/news-shared";
import { ROLE_PRESENTATION } from "@/roles/shared/features/roles/access-model";
import { readGovernanceConfiguration } from "@/roles/shared/features/roles/governance-configuration";
import { isRoleAssignmentActive } from "@/roles/shared/features/roles/role-assignment";
import { useRoleAssignmentStore } from "@/roles/shared/features/roles/role-assignment-store";

const governanceLinks = [
  { href: "/admin/users", label: "บัญชีผู้ใช้", detail: "กำหนดบทบาทและขอบเขตสิทธิ์ของแต่ละบัญชี", icon: "manage_accounts" },
  { href: "/admin/scopes", label: "บทบาทและขอบเขตสิทธิ์", detail: "ดูว่าแต่ละบทบาททำอะไรและเข้าถึงข้อมูลใดได้", icon: "shield_person" },
  { href: "/admin/organisations", label: "โครงสร้างองค์กร", detail: "ลำดับราชวิทยาลัย วิทยาลัย และสถาบัน", icon: "account_tree" },
  { href: "/admin/announcements", label: "ข่าวสารและประกาศ", detail: "เพิ่ม แก้ไข ลบ ข่าว รูปภาพ และไฟล์แนบ", icon: "campaign" },
  { href: "/admin/master-data", label: "ข้อมูลหลัก", detail: "วิทยาลัย หลักสูตร และรายวิชา", icon: "database" },
  { href: "/admin/terms", label: "วาระผู้ดำรงตำแหน่ง", detail: "ประธานและผู้ลงนามแต่ละช่วงเวลา", icon: "badge" },
  { href: "/admin/integrations", label: "การเชื่อมต่อระบบ", detail: "สถานะการเชื่อมต่อกับระบบภายนอก", icon: "hub" },
  { href: "/admin/audit", label: "ประวัติการทำรายการ", detail: "ตรวจสอบการทำรายการสำคัญย้อนหลัง", icon: "history" },
  { href: "/admin/settings", label: "ตั้งค่าระบบ", detail: "ค่าพื้นฐานของระบบ", icon: "settings" },
] as const;

// จำนวนบัญชีอ่านจาก localStorage ในเบราว์เซอร์ (หน้า build เป็น static) — server ยังไม่รู้ค่า
const subscribeStorage = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};
const readUserCount = () => {
  try {
    return readGovernanceConfiguration().userAssignments.length;
  } catch {
    return null;
  }
};

const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(new Date(iso));

export default function SuperAdminDashboardPage() {
  const today = useToday();
  const { announcements } = usePublicAnnouncements();
  const { events } = useAuditLog();
  const { assignments } = useRoleAssignmentStore();
  const userCount = useSyncExternalStore(subscribeStorage, readUserCount, () => null);

  const latestNews = byLatest(announcements).slice(0, 5);
  const newCount = announcements.filter((item) => isNew(item.publishedAt, today)).length;
  const activeTerms = assignments.filter((item) => isRoleAssignmentActive(item)).length;
  const recentEvents = [...events].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)).slice(0, 5);

  const metrics = [
    { label: "บัญชีผู้ใช้", value: userCount ?? "–", note: "บัญชีที่กำหนดสิทธิ์ไว้", icon: "group", href: "/admin/users", tone: "bg-admin-metric-info-soft text-admin-metric-info" },
    { label: "ข่าวสารและประกาศ", value: announcements.length, note: `ใหม่ใน 30 วัน ${newCount} รายการ`, icon: "campaign", href: "/admin/announcements", tone: "bg-admin-metric-accent-soft text-admin-metric-accent" },
    { label: "วาระที่มีผล", value: activeTerms, note: `จากทั้งหมด ${assignments.length} วาระ`, icon: "badge", href: "/admin/terms", tone: "bg-admin-metric-success-soft text-admin-metric-success" },
    { label: "เหตุการณ์ที่บันทึก", value: events.length, note: "บันทึกแล้วแก้ไขหรือลบไม่ได้", icon: "manage_search", href: "/admin/audit", tone: "bg-admin-metric-warning-soft text-admin-metric-warning" },
  ];

  return (
    <PageShell size="full" className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge variant="secondary">ผู้ดูแลระบบสูงสุด</Badge>
            <span className="text-xs text-muted-foreground">ระดับระบบ</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-admin-content md:text-3xl">ภาพรวมการกำกับระบบ</h1>
          <p className="mt-1 text-sm text-admin-content-muted">ดูแลบัญชี สิทธิ์ โครงสร้างองค์กร ข่าวสาร และการเชื่อมต่อระบบ พร้อมตรวจสอบประวัติการทำรายการ</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/admin/announcements">
              <span aria-hidden="true" className="material-symbols-outlined text-lg">add</span>
              เพิ่มข่าว/ประกาศ
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/audit">
              <span aria-hidden="true" className="material-symbols-outlined text-lg">manage_search</span>
              ดูประวัติการทำรายการ
            </Link>
          </Button>
        </div>
      </header>

      <section aria-label="สรุประบบ" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Link key={metric.label} href={metric.href} className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Card className="h-full border-admin-border shadow-sm transition-colors hover:border-primary/40">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-admin-content-muted">{metric.label}</p>
                    <p className="mt-2 text-3xl font-bold text-admin-content">{metric.value}</p>
                  </div>
                  <span aria-hidden="true" className={`material-symbols-outlined flex h-10 w-10 items-center justify-center rounded-full ${metric.tone}`}>{metric.icon}</span>
                </div>
                <p className="mt-3 text-xs text-admin-content-muted">{metric.note}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="border-admin-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-lg">ข่าวสารและประกาศล่าสุด</CardTitle>
            <Link href="/admin/announcements" className="text-sm font-semibold text-primary hover:underline">จัดการทั้งหมด</Link>
          </CardHeader>
          <CardContent>
            {latestNews.length ? (
              <ul className="divide-y divide-border">
                {latestNews.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link href={newsHref(item)} className="line-clamp-1 font-medium text-foreground hover:text-primary">{item.title}</Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {announcementCategoryLabel(item.category)} · {formatThaiDate(item.publishedAt)}
                        {item.pinned && " · ปักหมุด"}
                      </p>
                    </div>
                    {isNew(item.publishedAt, today) && <Badge className="shrink-0 bg-red-600 text-white">NEW</Badge>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">ยังไม่มีข่าวสาร</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-admin-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-lg">กิจกรรมล่าสุดในระบบ</CardTitle>
            <Link href="/admin/audit" className="text-sm font-semibold text-primary hover:underline">ดูทั้งหมด</Link>
          </CardHeader>
          <CardContent>
            {recentEvents.length ? (
              <ul className="divide-y divide-border">
                {recentEvents.map((event) => (
                  <li key={event.id} className="py-3">
                    <p className="line-clamp-1 font-medium text-foreground">{event.resource.label ?? event.resource.id}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {event.actor.userName} ({event.actor.role === "system_actor" ? "ระบบอัตโนมัติ" : ROLE_PRESENTATION[event.actor.role].label})
                      {" · "}{event.action}{" · "}{formatDateTime(event.occurredAt)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">ยังไม่มีกิจกรรม</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-admin-border shadow-sm">
        <CardHeader><CardTitle className="text-lg">งานกำกับระบบ</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {governanceLinks.map((item) => (
            <Link key={item.href} href={item.href} className="group flex items-start gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span aria-hidden="true" className="material-symbols-outlined mt-0.5 text-primary">{item.icon}</span>
              <span>
                <span className="block font-semibold text-foreground group-hover:text-primary">{item.label}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{item.detail}</span>
              </span>
            </Link>
          ))}
        </CardContent>
        <CardContent className="pt-0">
          <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning-on-soft">
            การอนุมัติตามขั้นตอนปกติ (หลักสูตร การสอบ คำร้อง วิจัย ใบรับรอง การเงิน และเอกสารลงนาม) เป็นหน้าที่ของเจ้าหน้าที่ราชวิทยาลัย
          </p>
        </CardContent>
      </Card>
    </PageShell>
  );
}
