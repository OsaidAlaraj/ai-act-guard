"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "../../components/app/AppShell";
import { Button } from "../../components/ui/button";

const PLACES = [
  { href: "/account", label: "Saved reports", icon: "doc" },
  { href: "/account/help", label: "Help requests", icon: "inbox" },
  { href: "/account/tools", label: "Your tools", icon: "wrench" },
  { href: "/account/settings", label: "Settings", icon: "settings" },
] as const;

/** The signed-in customer's pages: the same frame as the expert console. */
export function AccountShell({ email, children }: { email: string; children: ReactNode }) {
  const path = usePathname();
  return (
    <AppShell
      area="Your account"
      places={PLACES.map((p) => ({ ...p, current: p.href === path }))}
      foot={
        <>
          <p className="text-xs break-all text-muted-foreground">Signed in as {email}</p>
          <form action="/api/account/sign-out" method="post">
            <Button type="submit" variant="outline" size="sm">
              Sign out
            </Button>
          </form>
        </>
      }
    >
      <main id="main" className="shad-page rise flex w-full max-w-6xl flex-col gap-4">
        {children}
      </main>
    </AppShell>
  );
}
