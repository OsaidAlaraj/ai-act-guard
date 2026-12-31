"use client";
// The header of the public pages. It draws itself into a small dark bar once the page is under way.
import Link from "next/link";
import { useEffect, useState } from "react";
import type { HomeDoc } from "../site/defaults";
import { Icon } from "./icons";
import { Dialog, Wordmark } from "./ui";

const to = (href: string) => (href.startsWith("#") ? `/${href}` : href);
export function Bar({
  brand,
  nav,
  at,
}: {
  brand: HomeDoc["brand"];
  nav: HomeDoc["nav"];
  at?: string | undefined;
}) {
  const [open, setOpen] = useState(false),
    [small, setSmall] = useState(false),
    [who, setWho] = useState({ customer: false, expert: false });
  // The pages are static, so the header asks after it loads who is signed in here.
  useEffect(() => {
    let gone = false;
    fetch("/api/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : undefined))
      .then((v: { customer?: boolean; expert?: boolean } | undefined) => {
        if (!gone && v) setWho({ customer: !!v.customer, expert: !!v.expert });
      })
      .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, []);
  const account = who.customer ? "Your account" : nav.signIn.label;
  useEffect(() => {
    const read = () => setSmall((was) => scrollY > (was ? 40 : 140));
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, []);
  return (
    <header className="bar" data-small={small || undefined}>
      <div className="bar-in">
        <Wordmark name={brand.name} logo={brand.logo} />
        <nav className="bar-links" aria-label="Main">
          {nav.links
            .filter((l) => !["#customers", "#partners"].includes(l.href))
            .map((l) => (
              <Link key={l.href} href={to(l.href)}>
                {l.label}
              </Link>
            ))}
          <Link href={nav.news.href} aria-current={at === "/changelog" ? "page" : undefined}>
            {nav.news.label}
          </Link>
        </nav>
        <div className="bar-end">
          <Link className="bar-sign" href={nav.signIn.href}>
            <Icon name="user" />
            <span>{account}</span>
          </Link>
          {who.expert && (
            <Link className="bar-sign" href="/expert">
              <Icon name="user" />
              <span>Expert console</span>
            </Link>
          )}
          <Link className="btn btn-main btn-small bar-go" href={nav.cta.href}>
            {nav.cta.label}
          </Link>
          <button
            type="button"
            className="btn btn-line btn-small bar-menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            Menu
          </button>
        </div>
      </div>
      <Dialog open={open} title="Menu" side onClose={() => setOpen(false)}>
        <nav
          className="menu"
          aria-label="Menu"
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setOpen(false);
          }}
        >
          {nav.links.map((l) => (
            <Link key={l.href} href={to(l.href)}>
              {l.label}
            </Link>
          ))}
          <Link href={nav.news.href}>{nav.news.label}</Link>
          <Link href={nav.signIn.href}>{account}</Link>
          {who.expert && <Link href="/expert">Expert console</Link>}
          <Link className="btn btn-main" href={nav.cta.href}>
            {nav.cta.label}
          </Link>
        </nav>
      </Dialog>
    </header>
  );
}
