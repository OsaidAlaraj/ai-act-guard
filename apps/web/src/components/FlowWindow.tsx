"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import "../app/skin.css";
import { Glow } from "./glow/Glow";

interface Props {
  /** The tool being checked, once it has a name: "Support Assistant at Northstar Support Ltd". */
  subject?: string | undefined;
  /** Where in the flow the person is, as the last crumb. */
  where: string;
  /** Buttons at the right of the top bar. */
  actions?: ReactNode;
  /** A report is read full screen, on plain white. */
  full?: boolean;
  children: ReactNode;
}

/**
 * The frame of the check: one white window on the grain background, the height of the screen, with
 * its content scrolling inside. A report (`full`) fills the screen instead.
 */
export function FlowWindow({ subject, where, actions, full = false, children }: Props) {
  return (
    <main id="main" className={`keel-stage keel-flow skin${full ? " keel-flow--full" : ""}`}>
      {!full && <Glow />}
      <div className="flow-frame">
        <div className="flow-window">
          <div className="keel-bar">
            <nav aria-label="Where you are">
              <ol className="keel-crumbs">
                <li>
                  <Link href="/" className="keel-crumb-link" aria-label="Keel, front page">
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
          </div>
          <div className="keel-panel" data-flow-scroll>
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
