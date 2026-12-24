"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";

import { PAGE_CONTAINER, PageTitle } from "./PageTitle";

// หน้างานบริการ — หน้าตาตาม web.pharmacycouncil.org/service เนื้อหาเป็นบริการของราชวิทยาลัยฯ ที่มีหน้าใช้งานแล้ว
const PUBLIC_SERVICES = [
  { title: "ข่าวสารและประกาศ", desc: "ประกาศรับสมัคร ผลสอบ และข่าวประชาสัมพันธ์", href: "/news", image: "/images/careers/community.webp" },
  { title: "ผลการฝึกอบรม", desc: "ตรวจสอบรายชื่อผู้ผ่านการฝึกอบรม", href: "/announcements/training-results", image: "/images/careers/consumer.webp" },
  { title: "ดาวน์โหลดเอกสาร", desc: "แบบฟอร์ม คู่มือ และเอกสารเผยแพร่", href: "/announcements", image: "/images/highlight/highlight1.png" },
  { title: "กฎหมายที่เกี่ยวข้อง", desc: "ค้นหาข้อบังคับและประกาศ", href: "/laws", image: "/images/highlight/highlight3.png" },
  { title: "วิทยาลัยในกำกับ", desc: "รู้จักวิทยาลัยเฉพาะทาง", href: "/#colleges", image: "/images/careers/industrial.webp" },
  { title: "ติดต่อสอบถาม", desc: "ส่งข้อความถึงเจ้าหน้าที่ราชวิทยาลัย", href: "/contact", image: "/images/careers/hospital.webp" },
];

// ยังไม่เข้าสู่ระบบจะไปหน้า login ก่อน แล้ว login ส่งต่อมาที่บริการนั้นผ่าน ?next=
const MEMBER_SERVICES = [
  { title: "สมัครเข้ารับการฝึกอบรม", href: "/member/apply/training" },
  { title: "สมัครสอบเพื่อขอหนังสืออนุมัติ", href: "/member/apply/approval" },
  { title: "ติดตามใบสมัครของฉัน", href: "/member/applications" },
  { title: "หลักสูตรและรายวิชา", href: "/member/programs" },
  { title: "ลงทะเบียนเรียน", href: "/member/registration/courses" },
  { title: "ตารางเรียน", href: "/member/schedule" },
  { title: "ผลการเรียนและผลสอบ", href: "/member/results" },
  { title: "ระบบสะสมหน่วยกิต (Credit Bank)", href: "/member/credit-bank" },
  { title: "เอกสารรับรอง", href: "/member/certificates" },
  { title: "ทะเบียนสมาชิก", href: "/member/membership" },
  { title: "การเงินและใบเสร็จ", href: "/member/finance" },
  { title: "ชำระเงินค่าใบสมัคร", href: "/member/payments" },
];

const HEADING = "mb-5 text-[22px] font-semibold text-foreground sm:mb-6 sm:text-[28px] min-[90.0625rem]:mb-8 min-[90.0625rem]:text-[32px]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export function ServicePage() {
  const { session } = usePortalSession();

  return (
    <>
      <PageTitle title="งานบริการ" subtitle="งานบริการสำหรับประชาชนและสมาชิกราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" />

      <div className={`${PAGE_CONTAINER} space-y-8 pt-8 pb-10 sm:pb-16`}>
        <section aria-labelledby="public-services-heading">
          <h2 id="public-services-heading" className={HEADING}>บริการประชาชน</h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-3">
            {PUBLIC_SERVICES.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className={`relative isolate block min-h-28 overflow-hidden rounded-2xl bg-olive-150 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-landing-card-hover sm:min-h-56 sm:rounded-3xl ${FOCUS}`}
                >
                  {/* รูปอยู่ฝั่งขวา ไม่ให้ข้อความทับหน้าคน */}
                  <span className="absolute inset-y-0 right-0 -z-20 w-[65%]">
                    <Image src={s.image} alt="" fill sizes="(min-width: 1024px) 22vw, 33vw" className="object-cover object-[50%_25%]" />
                  </span>
                  <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-olive-700 from-35% to-transparent to-80%" />
                  <span className="block p-3 sm:p-7">
                    <span className="block text-[15px] leading-tight font-semibold sm:text-xl min-[90.0625rem]:text-2xl">{s.title}</span>
                    <span className="mt-1 block max-w-[75%] text-xs leading-snug sm:mt-1.5 sm:max-w-[60%] sm:text-sm sm:leading-6 min-[90.0625rem]:text-base">{s.desc}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="member-services-heading">
          <h2 id="member-services-heading" className={HEADING}>บริการสมาชิก</h2>
          <ol className="grid gap-3 sm:gap-5 md:grid-cols-2">
            {MEMBER_SERVICES.map((s, i) => (
              <li key={s.href}>
                <Link
                  href={session ? s.href : `/login?next=${encodeURIComponent(s.href)}`}
                  className={`flex items-center gap-2 rounded-2xl border border-black/3 bg-card px-4 py-4 text-sm font-semibold text-brand shadow-[0_4px_20px_rgb(0_0_0/0.05)] transition hover:scale-[1.01] sm:px-7 sm:py-5 sm:text-[17px] min-[90.0625rem]:text-xl ${FOCUS}`}
                >
                  <span className="tabular-nums">{i + 1}.</span>
                  <span className="min-w-0 flex-1">{s.title}</span>
                  <ChevronRight className="size-4 shrink-0 sm:hidden" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
