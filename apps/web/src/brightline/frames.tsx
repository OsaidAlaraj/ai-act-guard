// The public frame: announcement, header, menu and footer. The header draws itself into a small dark bar once the page is under way.
import Link from "next/link";
import type { ReactNode } from "react";
import type { HomeDoc } from "../site/defaults";
import { Bar } from "./bar";
import { Icon } from "./icons";
import { Logo } from "./ring";

export type Frame = Pick<HomeDoc, "brand" | "nav" | "footer">;
/** A link in the content may point at a section of the front page, from any page. */
export const to = (href: string) => (href.startsWith("#") ? `/${href}` : href);
/** The name split in two, so the footer can draw it large with its second half in a warm tone. */
const halves = (name: string) => {
  const at = Math.ceil(name.length / 2);
  return [name.slice(0, at), name.slice(at)] as const;
};

/** The footer closes the page with the name, as large as the page is wide. Its ring turns with the page. */
export function Foot({ brand, footer }: Pick<Frame, "brand" | "footer">) {
  const [a, b] = halves(brand.name);
  return (
    <footer className="foot">
      <div className="foot-top">
        <div className="foot-say">
          <p className="foot-name">
            <Logo />
            {brand.name}
          </p>
          <p>{footer.text}</p>
        </div>
        {footer.columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2>{c.title}</h2>
            {c.links.map((l) => (
              <Link key={l.label} href={to(l.href)}>
                {l.label}
              </Link>
            ))}
            {c.title === "Company" && <Link href="/changelog">What is new</Link>}
          </nav>
        ))}
      </div>
      <div className="foot-word" aria-hidden="true" data-a={a} data-b={b} />
      <div className="foot-end">
        <span>{footer.line}</span>
        <span>Indicative assessment, not legal advice.</span>
        <span>{footer.side}</span>
      </div>
    </footer>
  );
}
export const Page = ({
  frame,
  children,
  className = "",
  news,
  at,
}: {
  frame: Frame;
  children: ReactNode;
  className?: string;
  news?: boolean;
  at?: string;
}) => (
  <div className={`public ${className}`}>
    {news && (
      <aside aria-label="News">
        <Link className="news-bar" href="/changelog">
          <span>
            <b>New</b> Expert checks are sent only when you choose
          </span>
          <Icon name="arrow" />
        </Link>
      </aside>
    )}
    <Bar brand={frame.brand} nav={frame.nav} at={at} />
    <main id="main" tabIndex={-1}>
      {children}
    </main>
    <Foot brand={frame.brand} footer={frame.footer} />
  </div>
);
