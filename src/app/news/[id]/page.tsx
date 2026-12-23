import type { Metadata } from "next";

import { institutionInfo } from "@/roles/shared/data";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";
import { NewsDetailPage } from "@/roles/shared/features/landing/papc/NewsDetailPage";

export const metadata: Metadata = { title: `ข่าวสาร | ${institutionInfo.nameTh}` };

export default async function NewsArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-surface-container-low text-secondary-foreground antialiased">
        <Navbar />
        <main className="flex-1">
          <NewsDetailPage id={decodeURIComponent(id)} />
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}
