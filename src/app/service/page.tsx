import type { Metadata } from "next";

import { institutionInfo } from "@/roles/shared/data";
import { Footer } from "@/roles/shared/features/landing/papc/Footer";
import { LanguageProvider } from "@/roles/shared/features/landing/papc/LanguageProvider";
import { Navbar } from "@/roles/shared/features/landing/papc/Navbar";
import { ServicePage } from "@/roles/shared/features/landing/papc/ServicePage";

export const metadata: Metadata = { title: `งานบริการ | ${institutionInfo.nameTh}` };

export default function ServiceRoute() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-surface-container-low text-secondary-foreground antialiased">
        <Navbar />
        <main className="flex-1 bg-card">
          <ServicePage />
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}
