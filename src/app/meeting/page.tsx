import type { Metadata } from "next";

import { institutionInfo } from "@/roles/shared/data";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";
import { MeetingListPage } from "@/roles/shared/features/landing/papc/MeetingListPage";

export const metadata: Metadata = { title: `งานประชุม | ${institutionInfo.nameTh}` };

export default function MeetingPage() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-surface-container-low text-secondary-foreground antialiased">
        <Navbar />
        <main className="flex-1 bg-card">
          <MeetingListPage />
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}
