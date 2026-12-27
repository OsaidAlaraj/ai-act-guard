import Link from "next/link";
import type { ReactNode } from "react";
import "./home.css";

/** The frame of the plain public pages: the front page's bar and a short dark foot. */
export function Shell({
  name,
  cta,
  line,
  children,
}: {
  name: string;
  cta: { label: string; href: string };
  line: string;
  children: ReactNode;
}) {
  return (
    <div className="kh">
      <header className="kh-nav">
        <div className="kh-in">
          <p className="kh-brand">
            <Link href="/" className="kh-brand-link" aria-label={`${name}, front page`}>
              <span className="keel-mark" />
              {name}
            </Link>
          </p>
          <Link href="/" className="kh-signin kh-back">
            Back to the front page
          </Link>
          <Link href={cta.href} className="kh-btn kh-btn--ink">
            {cta.label}
          </Link>
        </div>
      </header>
      {children}
      <footer className="kh-foot kh-foot--short">
        <div className="kh-in">
          <nav aria-label="Legal">
            <Link href="/privacy">Privacy and policy</Link>
            <Link href="/terms">Terms of use</Link>
          </nav>
          <p>{line}</p>
        </div>
      </footer>
    </div>
  );
}
