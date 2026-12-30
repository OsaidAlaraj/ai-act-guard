"use client";
// The frame of the expert area: the places in a sidebar that folds to its icons, the account at its
// foot, the page beside it. The same markup as the design's Shell; each page writes its own heading.

import { LEGAL_CONTENT_VERSION } from "@aag/engine";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon, Solid, type SolidName } from "../../brightline/icons";
import { Dialog, toast, Wordmark } from "../../brightline/ui";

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

const ICONS: Readonly<Record<Place, SolidName>> = {
  overview: "home",
  cases: "doc",
  help: "inbox",
  log: "list",
  "test-cases": "flask",
  messages: "mail",
  website: "globe",
  team: "users",
};

const KEY = "bl-side";
const FOLD = "bl-side-fold";
const subscribe = (done: () => void) => {
  window.addEventListener(FOLD, done);
  return () => window.removeEventListener(FOLD, done);
};
const folded = () => {
  try {
    return localStorage.getItem(KEY) === "small";
  } catch {
    return false;
  }
};

/** The expert console: every place an expert goes in the sidebar, the account at its foot. */
export function ConsoleShell({
  email,
  role,
  waiting,
  helpNew,
  unread,
  brand,
  children,
}: {
  email: string;
  role: "admin" | "expert";
  waiting: number;
  /** Help requests nobody has accepted yet. */
  helpNew: number;
  unread: number;
  brand: string;
  children: ReactNode;
}) {
  const here = where(usePathname());
  // What was chosen last time; the server and the first paint show the menu open.
  const small = useSyncExternalStore(subscribe, folded, () => false);
  const [open, setOpen] = useState(false);
  const fold = () => {
    try {
      localStorage.setItem(KEY, small ? "" : "small");
    } catch {
      /* the choice lasts until the page is left */
    }
    window.dispatchEvent(new Event(FOLD));
  };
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

  async function leave() {
    const response = await fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }).catch(() => undefined);
    // Only a confirmed sign-out leaves the page: otherwise the session is still live.
    if (response?.ok) window.location.assign("/expert/sign-in");
    else toast("Sign out did not work. Try again.");
  }

  const list = (close?: () => void) =>
    places.map((p) => {
      const count = "badge" in p ? p.badge : 0;
      return (
        <Link
          key={p.id}
          href={p.href}
          className={p.id === "messages" ? "divide" : undefined}
          aria-current={here === p.id ? "page" : undefined}
          title={small ? p.label : undefined}
          {...(close ? { onClick: close } : {})}
        >
          <Solid name={ICONS[p.id]} />
          <span className="place">{p.label}</span>
          {count > 0 && (
            <b>
              {count}
              <span className="sr"> {"badge" in p ? p.word : ""}</span>
            </b>
          )}
        </Link>
      );
    });

  return (
    <div className="shell" data-small={small || undefined}>
      <header className="side">
        <div className="side-top">
          <Wordmark name={brand} />
          <button
            type="button"
            className="side-fold"
            aria-expanded={!small}
            aria-label={small ? "Show the menu’s names" : "Fold the menu"}
            onClick={fold}
          >
            <Icon name="panel" />
          </button>
        </div>
        <nav aria-label="Expert area">{list()}</nav>
        <div className="side-foot">
          <p className="place">Signed in as {email}</p>
          <button
            type="button"
            className="btn btn-line btn-small side-out"
            title={small ? "Sign out" : undefined}
            onClick={() => void leave()}
          >
            <Icon name="out" />
            <span className="place">Sign out</span>
          </button>
        </div>
      </header>
      <header className="side-phone">
        <Wordmark name={brand} />
        <button
          type="button"
          className="btn btn-line btn-small"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Icon name="menu" />
          Menu
        </button>
        <Dialog open={open} side title="Menu" onClose={() => setOpen(false)}>
          <nav className="side-list" aria-label="Expert area">
            {list(() => setOpen(false))}
          </nav>
          <p className="hint">Signed in as {email}</p>
          <button type="button" className="btn btn-line" onClick={() => void leave()}>
            Sign out
          </button>
        </Dialog>
      </header>
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <footer className="shell-foot">
        <Link href="/privacy">Privacy policy</Link>
        <Link href="/terms">Terms</Link>
        <span>Legal content version {LEGAL_CONTENT_VERSION}</span>
      </footer>
    </div>
  );
}
