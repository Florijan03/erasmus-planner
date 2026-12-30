import type { Metadata, Viewport } from "next";
import { DM_Sans, DM_Serif_Display } from "next/font/google";
import { Suspense } from "react";
import { DeskBar } from "@/components/DeskBar";
import { ArrivedAfterSaving, NavHistory } from "@/components/NavHistory";
import { OfflineSupport } from "@/components/OfflineSupport";
import { THEME_SCRIPT } from "@/components/theme";
import "./globals.css";
import { Toaster } from "@/components/Toast";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin", "latin-ext"],
});

const dmSerifDisplay = DM_Serif_Display({
  variable: "--font-dm-serif-display",
  weight: "400",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Erasmus planer",
  description: "Planiraj troškove svog Erasmus boravka · Plan the costs of your Erasmus stay.",
  appleWebApp: {
    capable: true,
    title: "Erasmus",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f2e8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f141c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script sets data-theme on <html> before React loads.
    <html lang="hr" className={`${dmSans.variable} ${dmSerifDisplay.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <OfflineSupport />
        <NavHistory />
        <ArrivedAfterSaving />
        <Suspense>
          <DeskBar />
        </Suspense>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
