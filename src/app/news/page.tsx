import type { Metadata } from "next";

import { institutionInfo } from "@/roles/shared/data";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";
import { NewsListPage } from "@/roles/shared/features/landing/papc/NewsListPage";

export const metadata: Metadata = { title: `ข่าวสารและประชาสัมพันธ์ | ${institutionInfo.nameTh}` };

export default function NewsPage() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-surface-container-low text-secondary-foreground antialiased">
        <Navbar />
        <main className="flex-1 bg-card">
          <NewsListPage />
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}
