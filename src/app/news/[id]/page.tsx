import type { Metadata } from "next";

import { NEWS_ANNOUNCEMENTS } from "@/domain/announcements/seed-news";
import { institutionInfo } from "@/roles/shared/data";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";
import { NewsDetailPage } from "@/roles/shared/features/landing/papc/NewsDetailPage";

type Props = { params: Promise<{ id: string }> };

// ข่าวที่ admin เพิ่มเองเก็บในเบราว์เซอร์ เซิร์ฟเวอร์จึงรู้ชื่อเฉพาะข่าวเริ่มต้น
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = decodeURIComponent((await params).id);
  const news = NEWS_ANNOUNCEMENTS.find((item) => item.slug === id || item.id === id);
  return { title: `${news?.title ?? "ข่าวสาร"} | ${institutionInfo.nameTh}`, description: news?.summary };
}

export default async function NewsArticlePage({ params }: Props) {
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
