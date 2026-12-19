"use client";

import { useId, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";

export interface RailItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon: IconName;
  readonly current?: boolean;
}

interface WindowProps {
  readonly rail: { readonly label: string; readonly items: readonly RailItem[] };
  /** The top bar: breadcrumb on the left; wrap actions in `.keel-bar-actions`. */
  readonly bar: ReactNode;
  readonly tabs?: ReactNode;
  readonly children: ReactNode;
}

/** The frosted window: rail, top bar, optional tabs, and the one white panel inside. */
export function GlassWindow({ rail, bar, tabs, children }: WindowProps) {
  return (
    <div className="keel-window">
      <nav className="keel-rail" aria-label={rail.label}>
        <span className="keel-mark" aria-hidden="true" />
        <ul>
          {rail.items.map((item) => (
            <li key={item.id}>
              <a
                href={item.href}
                aria-label={item.label}
                title={item.label}
                aria-current={item.current ? "page" : undefined}
              >
                <Icon name={item.icon} />
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="keel-main">
        <div className="keel-bar">{bar}</div>
        {tabs}
        <div className="keel-panel">{children}</div>
      </div>
    </div>
  );
}

export interface ShellTab {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
  readonly content: ReactNode;
}

/** Tabs for the window; arrow keys move between them, as in `Tabs.tsx`. Renders only the open panel. */
export function ShellTabs({
  label,
  tabs,
  active,
  onSelect,
}: {
  label: string;
  tabs: readonly ShellTab[];
  active: string;
  onSelect: (id: string) => void;
}) {
  const base = useId();
  const current = tabs.find((t) => t.id === active) ?? tabs[0]!;
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.indexOf(current) + step + tabs.length) % tabs.length]!;
    onSelect(next.id);
    document.getElementById(`${base}-tab-${next.id}`)?.focus();
  }
  return (
    <>
      <div className="keel-tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`${base}-tab-${t.id}`}
            type="button"
            role="tab"
            className="keel-tab"
            aria-selected={t === current}
            aria-controls={`${base}-panel`}
            tabIndex={t === current ? 0 : -1}
            onClick={() => onSelect(t.id)}
          >
            {t.label}
            {t.count !== undefined && <small>{t.count}</small>}
          </button>
        ))}
      </div>
      <div
        id={`${base}-panel`}
        role="tabpanel"
        aria-labelledby={`${base}-tab-${current.id}`}
        tabIndex={0}
      >
        {current.content}
      </div>
    </>
  );
}
