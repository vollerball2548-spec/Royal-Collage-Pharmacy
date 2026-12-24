import type { Metadata } from "next";

import { institutionInfo } from "@/roles/shared/data";
import { ContactSection } from "@/roles/shared/features/landing/papc/ContactSection";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";

export const metadata: Metadata = {
  title: `ติดต่อเรา | ${institutionInfo.nameTh}`,
  description: `ข้อมูลติดต่อ ${institutionInfo.nameTh}`,
};

export default function ContactPage() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-surface-container-low text-secondary-foreground antialiased">
        <Navbar />
        <main className="flex-1 bg-card">
          <ContactSection />
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}
