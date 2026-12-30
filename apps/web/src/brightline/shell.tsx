"use client";
// The frame of the signed-in areas: places in a sidebar that folds to its icons, the account at its foot, the page beside it.
import type { ReactNode } from "react";
import { useState } from "react";
import { Icon, Solid, type SolidName } from "./icons";
import { Dialog, Wordmark } from "./ui";

export interface Place {
  href: string;
  label: string;
  icon: SolidName;
  current: boolean;
  count?: number;
  word?: string;
  divide?: boolean;
}
const KEY = "bl-side";
const folded = () => {
  try {
    return localStorage.getItem(KEY) === "small";
  } catch {
    return false;
  }
};
export function Shell({
  area,
  places,
  who,
  onOut,
  title,
  lead,
  side,
  foot,
  children,
}: {
  area: string;
  places: readonly Place[];
  who: string;
  onOut: () => void;
  title?: ReactNode;
  lead?: ReactNode;
  side?: ReactNode;
  foot?: ReactNode;
  children?: ReactNode;
}) {
  const [small, setSmall] = useState(folded),
    [open, setOpen] = useState(false);
  const fold = () => {
    setSmall(!small);
    try {
      localStorage.setItem(KEY, small ? "" : "small");
    } catch {
      /* the choice lasts until the page is left */
    }
  };
  const list = (close?: () => void) =>
    places.map((p) => (
      <a
        key={p.href}
        href={p.href}
        className={p.divide ? "divide" : undefined}
        aria-current={p.current ? "page" : undefined}
        title={small ? p.label : undefined}
        onClick={close}
      >
        <Solid name={p.icon} />
        <span className="place">{p.label}</span>
        {!!p.count && (
          <b>
            {p.count}
            <span className="sr"> {p.word}</span>
          </b>
        )}
      </a>
    ));
  const out = (
    <button
      type="button"
      className="btn btn-line btn-small side-out"
      title={small ? "Sign out" : undefined}
      onClick={onOut}
    >
      <Icon name="out" />
      <span className="place">Sign out</span>
    </button>
  );
  return (
    <div className="shell" data-small={small || undefined}>
      <header className="side">
        <div className="side-top">
          <Wordmark />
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
        <nav aria-label={area}>{list()}</nav>
        <div className="side-foot">
          <p className="place">Signed in as {who}</p>
          {out}
        </div>
      </header>
      <header className="side-phone">
        <Wordmark />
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
          <nav className="side-list" aria-label={area}>
            {list(() => setOpen(false))}
          </nav>
          <p className="hint">Signed in as {who}</p>
          <button type="button" className="btn btn-line" onClick={onOut}>
            Sign out
          </button>
        </Dialog>
      </header>
      <main id="main" tabIndex={-1}>
        {title && <Top title={title} lead={lead} side={side} />}
        {children}
      </main>
      {foot && <footer className="shell-foot">{foot}</footer>}
    </div>
  );
}

/** The heading of a page inside the shell: its title, a line under it, and what sits at the side. */
export function Top({
  title,
  lead,
  side,
}: {
  title: ReactNode;
  lead?: ReactNode;
  side?: ReactNode;
}) {
  return (
    <div className="top">
      <div>
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {side && <div className="top-side">{side}</div>}
    </div>
  );
}
