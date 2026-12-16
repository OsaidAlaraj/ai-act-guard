import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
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
    <html lang="en" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
