import { PRODUCT_NAME } from "../lib/brand";
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import type { ReactNode } from "react";
import "./bl-base.css";
import "./bl-public.css";
import "./bl-check.css";
import "./bl-work.css";
import { Asker, Toasts } from "../brightline/ui";

// Geist, the one typeface of the Brightline design.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

const base = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  ...(base ? { metadataBase: new URL(/^https?:\/\//.test(base) ? base : `https://${base}`) } : {}),
  applicationName: `${PRODUCT_NAME}`,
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
    default: `${PRODUCT_NAME}: which EU AI Act rules apply to your AI tool`,
    template: `%s · ${PRODUCT_NAME}`,
  },
  description:
    "Find out which EU AI Act rules apply to your AI tool. Answer a few short questions and get a verdict, a reason, a source and a to-do list. Not legal advice.",
  openGraph: {
    title: `${PRODUCT_NAME}: which EU AI Act rules apply to your AI tool`,
    description:
      "Find out which EU AI Act rules apply to your AI tool. Answer a few short questions and get a verdict, a reason, a source and a to-do list. Not legal advice.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={geist.variable}>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        {children}
        <Asker />
        <Toasts />
      </body>
    </html>
  );
}
