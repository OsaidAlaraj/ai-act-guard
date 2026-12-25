"use client";

import { LEGAL_CONTENT_VERSION } from "@aag/engine";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { GlassWindow, type RailItem } from "../../components/keel/Shell";
import { Button } from "../../components/keel/Button";
import type { IconName } from "../../components/keel/icons";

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

const ICONS: Readonly<Record<Place, IconName>> = {
  overview: "home",
  cases: "doc",
  help: "inbox",
  log: "list",
  "test-cases": "flask",
  messages: "inbox",
  website: "globe",
  team: "users",
};

/** The console in the glass window: every place an expert goes in the rail, the account in the bar. */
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
  const items: RailItem[] = places.map((p) => ({
    id: p.id,
    href: p.href,
    icon: ICONS[p.id],
    current: here === p.id,
    // The count is part of the name, so it is read and never colour alone.
    label: "badge" in p && p.badge > 0 ? `${p.label}, ${p.badge} ${p.word}` : p.label,
  }));
  // A place the person may not use (it redirects) has no entry, and only needs a name for a moment.
  const current = places.find((p) => p.id === here)?.label ?? "Expert area";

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
    <div className="keel-stage desk-stage">
      <GlassWindow
        rail={{ label: "Expert area", items }}
        bar={
          <section className="desk-bar" aria-label="Where you are and your account">
            <Link className="desk-home" href="/" aria-label="Keel, front page">
              Keel
            </Link>
            <span aria-hidden="true">›</span>
            <span>Expert area</span>
            <span aria-hidden="true">›</span>
            <b>{current}</b>
            <div className="keel-bar-actions">
              <span className="desk-who" title={email}>
                Signed in as {email}
              </span>
              <Button variant="secondary" onClick={() => void leave()}>
                Sign out
              </Button>
            </div>
          </section>
        }
      >
        <main id="main" className="desk-main">
          {children}
          <p className="desk-foot">Legal content version {LEGAL_CONTENT_VERSION}</p>
        </main>
      </GlassWindow>
    </div>
  );
}
