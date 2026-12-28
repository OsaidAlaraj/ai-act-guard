import type { Metadata } from "next";
import { Geist, Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import "./keel.css";

// The Keel look (T-044): Inter for text, JetBrains Mono for small labels.
const keelSans = Inter({ subsets: ["latin"], variable: "--font-keel-sans" });
const keelMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-keel-mono" });

// The dashboard look agreed in Figma.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

const base = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  ...(base ? { metadataBase: new URL(/^https?:\/\//.test(base) ? base : `https://${base}`) } : {}),
  applicationName: "Keel",
  category: "business software",
  keywords: [
    "EU AI Act",
    "AI Act checker",
    "which AI Act rules apply",
    "AI Act deployer",
    "AI Act provider",
    "Article 50 transparency",
    "AI literacy Article 4",
    "high-risk AI Annex III",
  ],
  robots: { index: true, follow: true },
  title: {
    default: "Keel: which EU AI Act rules apply to your AI tool",
    template: "%s · Keel",
  },
  description:
    "Find out which EU AI Act rules apply to your AI tool. Answer a few short questions and get a verdict, a reason, a source and a to-do list. Not legal advice.",
  openGraph: {
    title: "Keel: which EU AI Act rules apply to your AI tool",
    description:
      "Find out which EU AI Act rules apply to your AI tool. Answer a few short questions and get a verdict, a reason, a source and a to-do list. Not legal advice.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${keelSans.variable} ${keelMono.variable} ${geist.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
