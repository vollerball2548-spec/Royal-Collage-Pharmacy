import type { Metadata } from "next";

import { institutionInfo } from "@/roles/shared/data";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";
import { LawsPage } from "@/roles/shared/features/landing/papc/LawsPage";

export const metadata: Metadata = { title: `กฎหมายที่เกี่ยวข้อง | ${institutionInfo.nameTh}` };

export default function LawsRoute() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-surface-container-low text-secondary-foreground antialiased">
        <Navbar />
        <main className="flex-1 bg-card">
          <LawsPage />
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}
