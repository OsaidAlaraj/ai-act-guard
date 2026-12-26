"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { GlassWindow } from "./keel/Shell";
import { Glow } from "./glow/Glow";

interface Props {
  /** The tool being checked, once it has a name: "Support Assistant at Northstar Support Ltd". */
  subject?: string | undefined;
  /** Where in the flow the person is, as the last crumb. */
  where: string;
  /** Buttons at the right of the top bar. */
  actions?: ReactNode;
  children: ReactNode;
}

/** The glass window every screen of the check sits in: one rail mark, one breadcrumb, one panel. */
export function FlowWindow({ subject, where, actions, children }: Props) {
  return (
    <main className="keel-stage keel-flow">
      <Glow />
      <GlassWindow
        rail={{
          label: "Keel",
          items: [
            { id: "home", label: "Keel, front page", href: "/", icon: "home" },
            { id: "check", label: "Check a tool", href: "/check", icon: "doc", current: true },
          ],
        }}
        bar={
          <>
            <nav aria-label="Where you are">
              <ol className="keel-crumbs">
                <li>
                  <Link href="/" className="keel-crumb-link">
                    Keel
                  </Link>
                </li>
                {subject && (
                  <li>
                    <b>{subject}</b>
                  </li>
                )}
                <li aria-current="page">{where}</li>
              </ol>
            </nav>
            {actions && <div className="keel-bar-actions">{actions}</div>}
          </>
        }
      >
        {children}
      </GlassWindow>
    </main>
  );
}
