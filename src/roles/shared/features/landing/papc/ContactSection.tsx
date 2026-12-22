"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Mail, MapPin, Phone, Send } from "lucide-react";
import { CONTACT_INFO } from "./data/mockData";

// หน้าตาตาม papc-pharmacy-web.vercel.app/contact — ยังไม่มีระบบรับข้อความ จึงส่งผ่านโปรแกรมอีเมลของผู้ใช้ (mailto)
const inputClass =
  "w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-olive-150";

export function ContactSection() {
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = `ชื่อ-นามสกุล: ${f.get("name")}\nเบอร์โทรศัพท์: ${f.get("phone")}\nอีเมล: ${f.get("email")}\n\n${f.get("message")}`;
    window.location.href = `mailto:${CONTACT_INFO.email}?subject=${encodeURIComponent(`ติดต่อราชวิทยาลัย: ${f.get("name")}`)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <section className="mx-auto w-full px-3 py-14 sm:px-[30px] min-[1441px]:max-w-[1920px] min-[1441px]:px-20!">
      <div className="mb-8 border-b border-olive-300 pb-4">
        <span className="text-xs font-semibold tracking-wider text-brand uppercase">ติดต่อราชวิทยาลัย</span>
        <h1 className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">
          ติดต่อราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
          สอบถามข้อมูลการสมัครฝึกอบรม การสอบ และการใช้งานระบบสมาชิก ดู{" "}
          <Link href="/announcements" className="font-medium text-brand hover:underline">
            ประกาศและเอกสารดาวน์โหลด
          </Link>
          ,{" "}
          <Link href="/#e-service" className="font-medium text-brand hover:underline">
            งานบริการออนไลน์
          </Link>{" "}
          หรือส่งข้อความถึงเจ้าหน้าที่ราชวิทยาลัย
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-olive-200 bg-olive-50 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-olive-800">{CONTACT_INFO.officeName}</h2>
            <p className="mt-1 text-xs text-muted-foreground">The Royal College of Pharmacy of Thailand</p>

            <ul className="mt-5 space-y-4 text-sm text-on-surface-variant">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                <span>
                  {CONTACT_INFO.addressLine1}
                  <br />
                  {CONTACT_INFO.addressLine2}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                <a href={CONTACT_INFO.phoneHref} className="hover:underline">
                  โทร. {CONTACT_INFO.phoneLabel}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                <a href={`mailto:${CONTACT_INFO.email}`} className="font-medium text-brand hover:underline">
                  {CONTACT_INFO.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="rounded-2xl border border-olive-200 bg-card p-6 shadow-xs sm:p-8 lg:col-span-7">
          <h2 className="text-lg font-bold text-foreground">กรอกแบบฟอร์มติดต่อเรา</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            ระบบจะเปิดโปรแกรมอีเมลของท่านพร้อมข้อความที่กรอก เพื่อส่งถึง {CONTACT_INFO.email}
          </p>

          {sent ? (
            <div className="mt-6 rounded-xl border border-olive-300 bg-olive-75 p-6 text-center" role="status">
              <CheckCircle2 className="mx-auto h-10 w-10 text-brand" aria-hidden="true" />
              <div className="mt-3 text-base font-semibold text-olive-800">เปิดโปรแกรมอีเมลแล้ว</div>
              <p className="mt-1 text-sm text-muted-foreground">
                กรุณากดส่งในโปรแกรมอีเมลของท่าน หากโปรแกรมไม่เปิด ส่งถึง {CONTACT_INFO.email} หรือโทร {CONTACT_INFO.phoneLabel}
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-4 rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-olive-700"
              >
                กรอกแบบฟอร์มอีกครั้ง
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-on-surface-variant">ชื่อ-นามสกุล *</span>
                  <input name="name" required type="text" autoComplete="name" placeholder="กรอกชื่อ-นามสกุล" className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-on-surface-variant">เบอร์โทรศัพท์ *</span>
                  <input name="phone" required type="tel" autoComplete="tel" placeholder="08x-xxx-xxxx" className={inputClass} />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-on-surface-variant">อีเมล *</span>
                <input name="email" required type="email" autoComplete="email" placeholder="name@example.com" className={inputClass} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-on-surface-variant">รายละเอียดที่ต้องการติดต่อ *</span>
                <textarea
                  name="message"
                  required
                  rows={4}
                  placeholder="ระบุเรื่องที่ต้องการสอบถาม เช่น หลักสูตร สาขา หรือเลขที่ใบสมัคร (ถ้ามี)..."
                  className={inputClass}
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-xs transition hover:bg-olive-700"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                ส่งข้อความถึงราชวิทยาลัย
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
