import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OrganizationLogo } from "@/roles/shared/components/brand/OrganizationLogo";
import Footer from "@/roles/shared/components/layout/Footer";
import { institutionInfo } from "@/roles/shared/data";
import { EDUCATION_COMMITTEE } from "@/roles/shared/data/education-committee";
import { PublicAnnouncementBoard } from "@/roles/shared/features/announcements/PublicAnnouncementBoard";

export const metadata: Metadata = {
  title: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย (PCOR)",
  description:
    "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย — ประกาศรับสมัคร ผลสอบ ประกาศรับรองผลการฝึกอบรม เอกสารดาวน์โหลด และวิทยาลัยเฉพาะทางทั้ง 7 แห่ง",
};

const missions = [
  "ผลิตและรับรองผู้มีความรู้ความชำนาญในการประกอบวิชาชีพเภสัชกรรม",
  "กำหนดและพัฒนามาตรฐานทางวิชาการของวิทยาลัยเฉพาะทางทั้ง 7 แห่ง",
  "ให้บริการวิชาการและเผยแพร่องค์ความรู้ด้านเภสัชกรรมแก่สังคม",
] as const;

const navLinks = [
  { href: "#about", label: "เกี่ยวกับเรา" },
  { href: "#announcements", label: "ข่าวสารและประกาศ" },
  { href: "#colleges", label: "คณะกรรมการและวิทยาลัย" },
  { href: "#contact", label: "ติดต่อเรา" },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-surface-container-low text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย หน้าแรก">
            <OrganizationLogo decorative className="h-11 w-auto shrink-0 object-contain sm:h-14" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold sm:text-base">ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย</span>
              <span className="block truncate text-xs text-muted-foreground">Royal College of Pharmacists of Thailand</span>
            </span>
          </Link>

          <nav aria-label="เมนูหน้าแรก" className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Button asChild variant="outline" className="hidden sm:inline-flex">
              <Link href="/admission">สมัครสมาชิก / สมัครสอบ</Link>
            </Button>
            <Button asChild>
              <Link href="/login">
                <span aria-hidden="true" className="material-symbols-outlined text-lg">login</span>
                เข้าสู่ระบบ
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section id="about" className="relative isolate overflow-hidden bg-primary text-primary-foreground">
          <div className="absolute inset-0 -z-20 bg-[url('/login_bg.png')] bg-cover bg-center opacity-25" aria-hidden="true" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary via-primary/95 to-brand-strong/90" aria-hidden="true" />

          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:px-8 lg:py-24">
            <div className="space-y-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="infoOverlay">PCOR</Badge>
                <span className="text-sm text-primary-foreground/80">ภายใต้สภาเภสัชกรรม</span>
              </div>
              <div className="space-y-4">
                <h1 className="font-heading text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                  ราชวิทยาลัยเภสัชกรรม<br className="hidden sm:block" />แห่งประเทศไทย
                </h1>
                <p className="max-w-2xl text-base leading-8 text-primary-foreground/85 sm:text-lg">
                  องค์กรวิชาชีพที่ทำหน้าที่ผลิต รับรอง และพัฒนาผู้มีความรู้ความชำนาญเฉพาะทาง
                  ในสาขาต่าง ๆ ของวิชาชีพเภสัชกรรม เพื่อยกระดับคุณภาพการบริบาลทางเภสัชกรรมของประเทศ
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg" className="bg-background text-foreground hover:bg-background/90">
                  <Link href="/login">
                    <span aria-hidden="true" className="material-symbols-outlined text-lg">login</span>
                    เข้าสู่ระบบสมาชิก
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                  <Link href="/admission">
                    <span aria-hidden="true" className="material-symbols-outlined text-lg">app_registration</span>
                    สมัครสมาชิก / สมัครสอบ
                  </Link>
                </Button>
                <Button asChild size="lg" variant="ghost" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                  <a href="#announcements">
                    <span aria-hidden="true" className="material-symbols-outlined text-lg">campaign</span>
                    ดูประกาศล่าสุด
                  </a>
                </Button>
              </div>

              <dl className="grid max-w-xl grid-cols-3 gap-3 pt-2">
                {[
                  { value: "7", label: "วิทยาลัยเฉพาะทาง" },
                  { value: "5", label: "หมวดประกาศ" },
                  { value: "2569", label: "ปีการศึกษา" },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-primary-foreground/15 bg-primary-foreground/5 px-4 py-3">
                    <dt className="text-xs text-primary-foreground/70">{stat.label}</dt>
                    <dd className="mt-1 text-2xl font-bold tabular-nums">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="grid gap-4">
              <article className="rounded-3xl border border-primary-foreground/15 bg-background/95 p-6 text-foreground shadow-app-float">
                <div className="flex items-center gap-2 text-primary">
                  <span aria-hidden="true" className="material-symbols-outlined">visibility</span>
                  <h2 className="text-lg font-semibold">วิสัยทัศน์</h2>
                </div>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  เป็นองค์กรวิชาชีพชั้นนำของประเทศที่รับรองและพัฒนาผู้มีความชำนาญเฉพาะทาง
                  ด้านเภสัชกรรมอย่างมีมาตรฐาน เป็นที่ยอมรับในระดับสากล
                </p>
              </article>

              <article className="rounded-3xl border border-primary-foreground/15 bg-background/95 p-6 text-foreground shadow-app-float">
                <div className="flex items-center gap-2 text-primary">
                  <span aria-hidden="true" className="material-symbols-outlined">flag</span>
                  <h2 className="text-lg font-semibold">พันธกิจ</h2>
                </div>
                <ul className="mt-3 space-y-3">
                  {missions.map((mission) => (
                    <li key={mission} className="flex gap-2 text-sm leading-6 text-muted-foreground">
                      <span aria-hidden="true" className="material-symbols-outlined mt-0.5 text-base text-success">check_circle</span>
                      <span>{mission}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section id="announcements" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Announcements &amp; Downloads</p>
              <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight">ข่าวสารและประกาศ</h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                ประกาศรับสมัคร รายชื่อผู้มีสิทธิ์สอบ ผลสอบ ประกาศรับรองรายชื่อผู้ผ่านการฝึกอบรม
                และเอกสารดาวน์โหลดจากราชวิทยาลัย
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/announcements/training-results">
                <span aria-hidden="true" className="material-symbols-outlined text-lg">verified</span>
                ประกาศผลการฝึกอบรม
              </Link>
            </Button>
          </div>

          <div className="rounded-3xl border border-border bg-card p-4 shadow-app-card sm:p-6">
            <PublicAnnouncementBoard />
          </div>
        </section>

        <section id="colleges" className="border-y border-border bg-background">
          <div className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Education Committee &amp; Colleges</p>
              <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight">คณะกรรมการการศึกษาและวิทยาลัยเฉพาะทาง 7 แห่ง</h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                คณะกรรมการการศึกษาทำหน้าที่กำกับมาตรฐานหลักสูตรและการฝึกอบรมร่วมกับวิทยาลัยเฉพาะทางแต่ละแห่ง
              </p>
            </div>

            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {EDUCATION_COMMITTEE.map((member) => (
                <li key={member.id} className="flex h-full flex-col rounded-3xl border border-border bg-card p-5 shadow-app-card">
                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={member.image}
                      alt={`ภาพคณะกรรมการ ${member.name}`}
                      className="size-16 shrink-0 rounded-2xl border border-border object-cover"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold">{member.name}</h3>
                      <p className="text-sm text-primary">{member.position}</p>
                    </div>
                  </div>

                  <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">วิทยาลัย</dt>
                      <dd className="font-medium">
                        <Badge variant="brand" className="mr-2">{member.collegeCode}</Badge>
                        {member.collegeName}
                      </dd>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span aria-hidden="true" className="material-symbols-outlined text-base">mail</span>
                      <a href={`mailto:${member.email}`} className="min-w-0 truncate hover:text-primary hover:underline">{member.email}</a>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span aria-hidden="true" className="material-symbols-outlined text-base">call</span>
                      <span>{member.phone}</span>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="contact" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid gap-6 rounded-3xl border border-border bg-card p-6 shadow-app-card sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Contact</p>
              <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">ติดต่อราชวิทยาลัย</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{institutionInfo.address}</p>
              <div className="mt-4 space-y-2 text-sm">
                <p className="flex items-center gap-2"><span aria-hidden="true" className="material-symbols-outlined text-base text-primary">call</span>{institutionInfo.phone}</p>
                <p className="flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-base text-primary">mail</span>
                  <a href={`mailto:${institutionInfo.emails.general}`} className="hover:text-primary hover:underline">{institutionInfo.emails.general}</a>
                </p>
              </div>
            </div>
            <div className="flex flex-col justify-center gap-3 rounded-2xl bg-surface-container-low p-5">
              <p className="text-sm font-semibold">พร้อมเริ่มต้นกับราชวิทยาลัย?</p>
              <p className="text-sm leading-6 text-muted-foreground">เข้าสู่ระบบเพื่อติดตามใบสมัคร ผลสอบ และประกาศรับรอง หรือสมัครสมาชิกใหม่ได้ทันที</p>
              <div className="flex flex-wrap gap-2">
                <Button asChild><Link href="/login">เข้าสู่ระบบ</Link></Button>
                <Button asChild variant="outline"><Link href="/admission">สมัครสมาชิก / สมัครสอบ</Link></Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <Footer />
      </div>
    </div>
  );
}
