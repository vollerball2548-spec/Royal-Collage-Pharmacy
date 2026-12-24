"use client";

import Link from "next/link";
import { ClipboardCheck, FilePlus2, LibraryBig, Wallet } from "lucide-react";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import { useLang } from "./LanguageProvider";
import styles from "./EServiceSection.module.css";

// ปุ่มลัดไปบริการสมาชิกที่ใช้บ่อย — ยังไม่เข้าสู่ระบบจะไปหน้า login ก่อน แล้ว login ส่งต่อมาที่หน้าเดิมผ่าน ?next=
const E_SERVICES = [
  {
    title: ["สมัครเข้ารับการฝึกอบรม", "Apply for Training"],
    desc: ["สมัครหลักสูตรฝึกอบรมเฉพาะทางของวิทยาลัยในกำกับ และสมัครสอบ", "Apply for specialty training programmes and examinations"],
    Icon: FilePlus2,
    href: "/member/apply/training",
  },
  {
    title: ["ลงทะเบียนเรียน", "Course Registration"],
    desc: ["เลือกรายวิชาและลงทะเบียนเรียนในหลักสูตรที่ได้รับการตอบรับ", "Choose and register for courses in your accepted programme"],
    Icon: LibraryBig,
    href: "/member/registration/courses",
  },
  {
    title: ["ผลการเรียนและผลสอบ", "Results & Grades"],
    desc: ["ตรวจสอบผลการเรียน ผลสอบระหว่างเรียน และความคืบหน้าของหลักสูตร", "Check grades, in-course exam results and programme progress"],
    Icon: ClipboardCheck,
    href: "/member/results",
  },
  {
    title: ["ชำระค่าธรรมเนียม", "Fees & Payments"],
    desc: ["ชำระค่าสมัครและค่าธรรมเนียมการศึกษา พร้อมดาวน์โหลดใบเสร็จ", "Pay application and tuition fees and download receipts"],
    Icon: Wallet,
    href: "/member/finance",
  },
] as const;

export function EServiceSection() {
  const { t } = useLang();
  const { session } = usePortalSession();
  return (
    <section id="e-service" className={`${styles.section} scroll-mt-[72px] sm:scroll-mt-[111px] lg:scroll-mt-[149px]`} aria-labelledby="eservice-heading">
      <div className={styles.sectionCon}>
        <div className={styles.sectionHeader}>
          <h2 id="eservice-heading" className={styles.title}>
            E-Service
          </h2>
        </div>
        <div className={styles.grid}>
          {E_SERVICES.map((s) => (
            <Link
              key={s.href}
              href={session ? s.href : `/login?next=${encodeURIComponent(s.href)}`}
              className={styles.card}
            >
              <div className={styles.iconCircle}>
                <s.Icon className={styles.icon} strokeWidth={1.8} aria-hidden="true" />
              </div>
              <h3 className={styles.cardTitle}>{t(s.title[0], s.title[1])}</h3>
              <p className={styles.cardDesc}>{t(s.desc[0], s.desc[1])}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
