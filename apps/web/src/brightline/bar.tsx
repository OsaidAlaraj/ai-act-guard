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
    [who, setWho] = useState<{ customer: boolean; expert: boolean }>();
  // The pages are static, so the header asks after it loads who is signed in here.
  useEffect(() => {
    let gone = false;
    fetch("/api/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : undefined))
      .then((v: { customer?: boolean; expert?: boolean } | undefined) => {
        if (!gone) setWho({ customer: !!v?.customer, expert: !!v?.expert });
      })
      .catch(() => !gone && setWho({ customer: false, expert: false }));
    return () => {
      gone = true;
    };
  }, []);
  // Until the answer is in, the slot keeps its place without saying anything, so a signed-in
  // person never sees "Sign in" flash up. Signed out: "Sign in". An expert has the console in
  // its place; someone who is both has both.
  const links: { label: string; href: string }[] = !who
    ? []
    : [
        ...(who.customer ? [{ label: "Your account", href: nav.signIn.href }] : []),
        ...(who.expert ? [{ label: "Expert console", href: "/expert" }] : []),
        ...(who.customer || who.expert ? [] : [{ label: nav.signIn.label, href: nav.signIn.href }]),
      ];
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
          <Link href="/changelog" aria-current={at === "/changelog" ? "page" : undefined}>
            What is new
          </Link>
        </nav>
        <div className="bar-end">
          {who ? (
            links.map((l) => (
              <Link key={l.href} className="bar-sign" href={l.href}>
                <Icon name="user" />
                <span>{l.label}</span>
              </Link>
            ))
          ) : (
            <span className="bar-sign" aria-hidden="true" style={{ visibility: "hidden" }}>
              <Icon name="user" />
              <span>{nav.signIn.label}</span>
            </span>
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
          <Link href="/changelog">What is new</Link>
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
          <Link className="btn btn-main" href={nav.cta.href}>
            {nav.cta.label}
          </Link>
        </nav>
      </Dialog>
    </header>
  );
}
