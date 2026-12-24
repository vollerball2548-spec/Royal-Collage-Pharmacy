"use client";

import { useState, type ComponentProps } from "react";
import { CheckCircle2, Mail, Phone, User, type LucideIcon } from "lucide-react";

import { institutionInfo } from "@/roles/shared/data";

import { CONTACT_INFO } from "./data/mockData";
import { PAGE_CONTAINER, PageTitle } from "./PageTitle";

// หน้าตาตาม web.pharmacycouncil.org/contact — ยังไม่มีระบบรับข้อความ จึงส่งผ่านโปรแกรมอีเมลของผู้ใช้ (mailto) และไม่มีช่องรูปตัวอักษร
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const FIELD = `block w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground sm:text-base ${FOCUS}`;
const CARD = "rounded-3xl border border-olive-200 bg-card p-6 shadow-sm sm:p-8";
const MAP_URL =
  "https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1sThe+Pharmacy+Council+of+Thailand+88/19+Nonthaburi!6i16!3m1!1sth!5m1!1sth";

const CHANNELS = [
  { icon: Phone, title: "เบอร์โทรศัพท์", label: CONTACT_INFO.phoneLabel, href: CONTACT_INFO.phoneHref },
  { icon: Mail, title: "อีเมล", label: CONTACT_INFO.email, href: `mailto:${CONTACT_INFO.email}` },
];

function Field({ icon: Icon, label, ...input }: { icon?: LucideIcon; label: string } & ComponentProps<"input">) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />}
      <input required aria-label={label} placeholder={label} className={`${FIELD} h-11 sm:h-12 ${Icon ? "pl-11" : ""}`} {...input} />
    </div>
  );
}

export function ContactSection() {
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = `ชื่อ-นามสกุล: ${f.get("name")}\nเบอร์โทรศัพท์: ${f.get("phone")}\nอีเมล: ${f.get("email")}\n\n${f.get("message")}`;
    window.location.href = `mailto:${CONTACT_INFO.email}?subject=${encodeURIComponent(`ติดต่อราชวิทยาลัย: ${f.get("subject")}`)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <>
      <PageTitle title="ติดต่อเรา" subtitle="ช่องทางติดต่อราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" />

      <div className={`${PAGE_CONTAINER} space-y-8 pt-6 pb-10 sm:pb-14`}>
        <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
          <section aria-labelledby="contact-form-heading" className={CARD}>
            <h2 id="contact-form-heading" className="mb-6 text-xl font-semibold text-foreground sm:text-2xl">แบบฟอร์มติดต่อสอบถาม</h2>
            {sent ? (
              <div className="rounded-xl border border-olive-300 bg-olive-75 p-6 text-center" role="status">
                <CheckCircle2 className="mx-auto h-10 w-10 text-brand" aria-hidden="true" />
                <div className="mt-3 text-base font-semibold text-olive-800">เปิดโปรแกรมอีเมลแล้ว</div>
                <p className="mt-1 text-sm text-muted-foreground">
                  กรุณากดส่งในโปรแกรมอีเมลของท่าน หากโปรแกรมไม่เปิด ส่งถึง {CONTACT_INFO.email} หรือโทร {CONTACT_INFO.phoneLabel}
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className={`mt-4 rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-olive-700 ${FOCUS}`}
                >
                  กรอกแบบฟอร์มอีกครั้ง
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <Field icon={User} label="ชื่อ - นามสกุล" name="name" autoComplete="name" maxLength={120} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field icon={Phone} label="โทรศัพท์" name="phone" type="tel" autoComplete="tel" maxLength={30} />
                  <Field icon={Mail} label="อีเมล" name="email" type="email" autoComplete="email" maxLength={200} />
                </div>
                <Field label="หัวข้อที่ต้องการติดต่อ" name="subject" maxLength={200} />
                <textarea name="message" required rows={5} maxLength={5000} aria-label="ข้อความ" placeholder="ข้อความ" className={`${FIELD} min-h-36 py-2`} />
                <button
                  type="submit"
                  className={`h-11 w-full rounded-xl bg-brand text-[15px] font-semibold text-primary-foreground transition hover:bg-olive-800 sm:h-12 sm:text-base ${FOCUS}`}
                >
                  ส่งข้อความ
                </button>
                <p className="text-center text-sm text-muted-foreground">
                  ระบบจะเปิดโปรแกรมอีเมลของท่านพร้อมข้อความที่กรอก เพื่อส่งถึง {CONTACT_INFO.email}
                </p>
              </form>
            )}
          </section>

          <aside className={`${CARD} flex flex-col gap-6`}>
            <div>
              <h2 className="text-xl font-semibold text-foreground sm:text-2xl">{institutionInfo.nameTh}</h2>
              <p className="mt-1 text-sm text-muted-foreground">The Royal College of Pharmacy of Thailand</p>
              <address className="mt-3 text-[15px] leading-7 text-on-surface-variant not-italic sm:text-base">
                สภาเภสัชกรรม {CONTACT_INFO.addressLine1}
                <br />
                {CONTACT_INFO.addressLine2}
              </address>
            </div>
            <div className="mt-auto space-y-3">
              {CHANNELS.map(({ icon: Icon, title, label, href }) => (
                <div key={title} className="flex items-center gap-4 rounded-2xl border border-olive-200 bg-surface-container-low px-5 py-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-card text-brand">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-foreground sm:text-base">{title}</h3>
                    <a href={href} className={`text-[13px] break-words text-on-surface-variant hover:text-brand hover:underline sm:text-sm ${FOCUS}`}>{label}</a>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>

        <iframe
          src={MAP_URL}
          title="แผนที่ตั้งสำนักงาน อาคารมหิตลาธิเบศร กระทรวงสาธารณสุข"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="aspect-4/3 w-full rounded-3xl border border-olive-200 bg-olive-50 shadow-sm sm:aspect-21/9"
        />
      </div>
    </>
  );
}
