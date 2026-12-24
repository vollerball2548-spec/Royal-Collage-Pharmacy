import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { MockDbProvider } from "@/providers/mock-db-provider";
import { organizationBrand } from "@/roles/shared/brand/organization";
import "./globals.css";

// ไฟล์ฟอนต์อยู่ใน repo (src/app/fonts) — build ไม่ต้องโหลดจาก Google Fonts และไม่ขึ้นกับ cache ของเครื่อง
// ยังใช้ next/font (preload, fallback metrics) ตามเดิม · ชุดย่อยเท่ากับที่เคยตั้ง: Geist latin, Kanit thai + latin
const geist = localFont({
  variable: "--font-geist",
  src: "./fonts/geist-latin-variable.woff2",
  weight: "400 700",
});

const kanitLatin = localFont({
  variable: "--font-kanit-latin",
  src: [
    { path: "./fonts/kanit-latin-300.woff2", weight: "300" },
    { path: "./fonts/kanit-latin-400.woff2", weight: "400" },
    { path: "./fonts/kanit-latin-500.woff2", weight: "500" },
    { path: "./fonts/kanit-latin-600.woff2", weight: "600" },
  ],
});

const kanitThai = localFont({
  variable: "--font-kanit-thai",
  src: [
    { path: "./fonts/kanit-thai-300.woff2", weight: "300" },
    { path: "./fonts/kanit-thai-400.woff2", weight: "400" },
    { path: "./fonts/kanit-thai-500.woff2", weight: "500" },
    { path: "./fonts/kanit-thai-600.woff2", weight: "600" },
  ],
});

export const metadata: Metadata = {
  title: {
    default: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย — The Royal College of Pharmacy of Thailand",
    template: "%s — The Royal College of Pharmacy of Thailand",
  },
  description:
    "ระบบสารสนเทศสถาบัน ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย สภาเภสัชกรรม",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: organizationBrand.royalCollege.assets.favicon32, sizes: "32x32", type: "image/png" },
      { url: organizationBrand.royalCollege.assets.favicon16, sizes: "16x16", type: "image/png" },
    ],
    shortcut: organizationBrand.royalCollege.assets.favicon,
    apple: [{
      url: organizationBrand.royalCollege.assets.appleTouchIcon,
      sizes: "180x180",
      type: "image/png",
    }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${geist.variable} ${kanitLatin.variable} ${kanitThai.variable} h-full antialiased`}
    >
      <head>
        {/* App Router root layout makes this icon font global. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <MockDbProvider>
          {children}
        </MockDbProvider>
        <Toaster richColors position="bottom-right" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(registration) {
                    console.log('ServiceWorker registration successful with scope: ', registration.scope);
                  }, function(err) {
                    console.log('ServiceWorker registration failed: ', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
