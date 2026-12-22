import type { Metadata } from "next";

import { institutionInfo } from "@/roles/shared/data";
import { DownloadsSection } from "@/roles/shared/features/landing/papc/DownloadsSection";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";

export const metadata: Metadata = { title: `ดาวน์โหลด | ${institutionInfo.nameTh}` };

export default function AnnouncementsPage() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-surface-container-low text-secondary-foreground antialiased">
        <Navbar />
        <main className="flex-1">
          <DownloadsSection />
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}
