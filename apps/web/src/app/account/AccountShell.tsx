"use client";
// The signed-in customer's pages: the Brightline sidebar with the account at its foot, the page beside it.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Shell, type Place } from "../../brightline/shell";
import "./bl-account.css";

const PLACES: readonly Omit<Place, "current">[] = [
  { href: "/account", label: "Saved reports", icon: "report" },
  { href: "/account/tools", label: "Your tools", icon: "wrench" },
  { href: "/account/help", label: "Help requests", icon: "inbox" },
  { href: "/account/settings", label: "Settings", icon: "settings" },
];

/** A page under a place keeps that place lit; "Saved reports" also holds a report's to-do tracker. */
const isCurrent = (href: string, path: string) =>
  path === href ||
  (href === "/account" ? path.startsWith("/account/report/") : path.startsWith(`${href}/`));

/** Signing out is a plain form post, so the server ends the session and sends the person back. */
function signOut() {
  const form = document.createElement("form");
  form.method = "post";
  form.action = "/api/account/sign-out";
  document.body.append(form);
  form.submit();
}

export function AccountShell({
  email,
  title,
  lead,
  side,
  children,
}: {
  email: string;
  title: ReactNode;
  lead?: ReactNode;
  side?: ReactNode;
  children?: ReactNode;
}) {
  const path = usePathname();
  return (
    <Shell
      area="Your account"
      places={PLACES.map((p) => ({ ...p, current: isCurrent(p.href, path) }))}
      who={email}
      onOut={signOut}
      title={title}
      lead={lead}
      side={side}
      foot={
        <>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms</Link>
          <span>Indicative assessments, not legal advice.</span>
        </>
      }
    >
      {children}
    </Shell>
  );
}
