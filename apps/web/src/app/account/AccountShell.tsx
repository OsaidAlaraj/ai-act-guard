"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Shell, type Place } from "../../brightline/shell";

const PLACES = [
  { href: "/account", label: "Saved reports", icon: "doc" },
  { href: "/account/tools", label: "Your tools", icon: "wrench" },
  { href: "/account/help", label: "Help requests", icon: "inbox" },
  { href: "/account/settings", label: "Settings", icon: "settings" },
] as const satisfies readonly Omit<Place, "current">[];

/** A page under a place keeps that place lit; "Saved reports" is only itself. */
const isCurrent = (href: string, path: string) =>
  path === href || (href !== "/account" && path.startsWith(`${href}/`));

/** Ends the sign-in on this device, then lands on the sign-in page. */
async function signOut() {
  await fetch("/api/account/sign-out", { method: "POST" }).catch(() => undefined);
  window.location.assign("/account");
}

/** The signed-in customer's pages: the same frame as the expert console. */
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
      onOut={() => void signOut()}
      title={title}
      lead={lead}
      side={side}
      foot={
        <>
          <a href="/privacy">Privacy policy</a>
          <a href="/terms">Terms</a>
        </>
      }
    >
      {children}
    </Shell>
  );
}
