import Link from "next/link";
import type { ReactNode } from "react";
import { Glow } from "../glow/Glow";
import "../../app/skin.css";

/** A screen for someone who is not signed in: a white window over the grain background. */
export function AuthWindow({ where, children }: { where: string; children: ReactNode }) {
  return (
    <main id="main" className="keel-stage skin auth">
      <Glow />
      <div className="auth-frame">
        <div className="auth-panel">
          <nav className="auth-bar" aria-label="Where you are">
            <Link href="/">Keel</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{where}</span>
          </nav>
          <div className="auth-body">{children}</div>
        </div>
      </div>
    </main>
  );
}
