"use client";

import { LEGAL_CONTENT_VERSION } from "@aag/engine";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "../../components/Logo";

type Place = "overview" | "cases" | "log" | "test-cases" | "messages" | "website" | "team";

function where(pathname: string): Place {
  const second = pathname.split("/")[2];
  if (!second) return "overview";
  if (
    second === "test-cases" ||
    second === "team" ||
    second === "log" ||
    second === "messages" ||
    second === "website"
  ) {
    return second;
  }
  // The case list, and every case opened from it (its id is the second segment).
  return "cases";
}

/** The console's way around: every place an expert goes, always in view. */
export function ConsoleNav({
  email,
  role,
  waiting,
  unread,
}: {
  email: string;
  role: "admin" | "expert";
  waiting: number;
  unread: number;
}) {
  const pathname = usePathname();
  const here = where(pathname);
  // Remembered by page, so going anywhere closes the menu by itself.
  const [openOn, setOpenOn] = useState<string>();
  const open = openOn === pathname;
  const items = [
    { id: "overview", href: "/expert", label: "Overview" },
    { id: "cases", href: "/expert/cases", label: "Cases", badge: waiting },
    { id: "log", href: "/expert/log", label: "Assessment log" },
    { id: "test-cases", href: "/expert/test-cases", label: "Test cases" },
    // The inbox, the public pages and the people are for the site's admins.
    ...(role === "admin"
      ? ([
          { id: "messages", href: "/expert/messages", label: "Messages", badge: unread },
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
    else window.alert("Sign out did not work. Try again.");
  }

  return (
    <aside className="console-side" data-open={open || undefined}>
      <p className="brand">
        <Link href="/" className="brand-home" aria-label="Keel, front page">
          <Logo />
          Keel
        </Link>
      </p>
      <p className="side-kind">Expert area</p>
      {/* Phones only: the places and the account stay folded until asked for. */}
      <button
        type="button"
        className="side-menu"
        aria-expanded={open}
        onClick={() => setOpenOn(open ? undefined : pathname)}
      >
        Menu
        {waiting + unread > 0 && (
          <span className="count" aria-label={`${waiting + unread} need attention`}>
            {waiting + unread}
          </span>
        )}
      </button>
      <nav aria-label="Expert area">
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <Link
                onClick={() => setOpenOn(undefined)}
                href={item.href}
                aria-current={here === item.id ? "page" : undefined}
              >
                {item.label}
                {"badge" in item && item.badge > 0 && (
                  <span
                    className="count"
                    aria-label={`${item.badge} ${item.id === "messages" ? "unread" : "waiting"}`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="side-foot">
        <p className="muted" title={email}>
          Signed in as {email}
        </p>
        <button type="button" className="quiet" onClick={() => void leave()}>
          Sign out
        </button>
        <small className="muted">Legal content version {LEGAL_CONTENT_VERSION}</small>
      </div>
    </aside>
  );
}
