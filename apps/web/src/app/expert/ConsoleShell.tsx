"use client";

import { LEGAL_CONTENT_VERSION } from "@aag/engine";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell, type AppPlace } from "../../components/app/AppShell";
import { Button } from "../../components/ui/button";

type Place = "overview" | "cases" | "help" | "log" | "test-cases" | "messages" | "website" | "team";

function where(pathname: string): Place {
  const second = pathname.split("/")[2];
  if (!second) return "overview";
  if (
    second === "test-cases" ||
    second === "team" ||
    second === "log" ||
    second === "help" ||
    second === "messages" ||
    second === "website"
  ) {
    return second;
  }
  // The case list, and every case opened from it (its id is the second segment).
  return "cases";
}

const ICONS: Readonly<Record<Place, AppPlace["icon"]>> = {
  overview: "home",
  cases: "doc",
  help: "inbox",
  log: "list",
  "test-cases": "flask",
  messages: "mail",
  website: "globe",
  team: "users",
};

/** The expert console: every place an expert goes in the sidebar, the account at its foot. */
export function ConsoleShell({
  email,
  role,
  waiting,
  helpNew,
  unread,
  children,
}: {
  email: string;
  role: "admin" | "expert";
  waiting: number;
  /** Help requests nobody has accepted yet. */
  helpNew: number;
  unread: number;
  children: ReactNode;
}) {
  const here = where(usePathname());
  const places = [
    { id: "overview", href: "/expert", label: "Overview" },
    { id: "cases", href: "/expert/cases", label: "Cases", badge: waiting, word: "waiting" },
    { id: "help", href: "/expert/help", label: "Help requests", badge: helpNew, word: "new" },
    { id: "log", href: "/expert/log", label: "Assessment log" },
    { id: "test-cases", href: "/expert/test-cases", label: "Test cases" },
    // The inbox, the public pages and the people are for the site's admins.
    ...(role === "admin"
      ? ([
          {
            id: "messages",
            href: "/expert/messages",
            label: "Messages",
            badge: unread,
            word: "unread",
          },
          { id: "website", href: "/expert/website", label: "Website" },
        ] as const)
      : []),
    { id: "team", href: "/expert/team", label: role === "admin" ? "Team and system" : "System" },
  ] as const;
  const items: AppPlace[] = places.map((p) => ({
    href: p.href,
    label: p.label,
    icon: ICONS[p.id],
    current: here === p.id,
    divide: p.id === "messages",
    count: "badge" in p ? p.badge : undefined,
    // The count is part of the name, so it is read and never colour alone.
    name: "badge" in p && p.badge > 0 ? `${p.label}, ${p.badge} ${p.word}` : undefined,
  }));

  async function leave() {
    const response = await fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }).catch(() => undefined);
    // Only a confirmed sign-out leaves the page: otherwise the session is still live.
    if (response?.ok) window.location.assign("/expert/sign-in");
    else window.alert("Sign out did not work. Try again.");
  }

  return (
    <AppShell
      area="Expert area"
      places={items}
      foot={
        <>
          <p className="text-xs wrap-anywhere text-muted-foreground">Signed in as {email}</p>
          <Button variant="outline" size="sm" className="self-start" onClick={() => void leave()}>
            Sign out
          </Button>
        </>
      }
    >
      <main id="main" className="desk-main skin">
        {children}
        <p className="desk-foot">Legal content version {LEGAL_CONTENT_VERSION}</p>
      </main>
    </AppShell>
  );
}
