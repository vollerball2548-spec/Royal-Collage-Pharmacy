import type { Metadata } from "next";

import { CareersSection } from "@/roles/shared/features/landing/papc/CareersSection";
import { CollegesSection } from "@/roles/shared/features/landing/papc/CollegesSection";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { HeroBanner } from "@/roles/shared/features/landing/papc/HeroBanner";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";
import { NewsSection } from "@/roles/shared/features/landing/papc/NewsSection";
import { OfficeMeetingsSection } from "@/roles/shared/features/landing/papc/OfficeMeetingsSection";
import { SidebarTabsSection } from "@/roles/shared/features/landing/papc/SidebarTabsSection";

export const metadata: Metadata = {
  title: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย",
  description:
    "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย — ประกาศรับสมัคร ผลสอบ ประกาศรับรองผลการฝึกอบรม เอกสารดาวน์โหลด และวิทยาลัยเฉพาะทาง",
};

// หน้าตาและโครงหน้าถอดจาก github.com/BunyawatCharnwechsart/papc-pharmacy-web — ข้อมูลในแต่ละส่วนยังเป็นของ PAPC รอเปลี่ยนเป็นของราชวิทยาลัย
export default function HomePage() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-surface-container-low text-secondary-foreground antialiased">
        <Navbar />
        <main className="flex-1">
          <HeroBanner />
          <SidebarTabsSection />
          {/* ซ่อน E-Service ไว้ก่อน (บริการอยู่ที่หน้า /service): เปิดคืนด้วย <EServiceSection /> ตรงนี้ */}
          <CareersSection />
          <CollegesSection />
          <OfficeMeetingsSection />
          <NewsSection showViewAll />
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}
