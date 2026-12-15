"use client";

import { useId, type KeyboardEvent, type ReactNode } from "react";

export interface Tab {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
  readonly content: ReactNode;
}

interface Props {
  label: string;
  tabs: readonly Tab[];
  active: string;
  onSelect: (id: string) => void;
}

/** Arrow keys move between tabs, as the platform's own tabs do. */
export function Tabs({ label, tabs, active, onSelect }: Props) {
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
      <div className="tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`${base}-tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={t === current}
            aria-controls={`${base}-panel`}
            tabIndex={t === current ? 0 : -1}
            onClick={() => onSelect(t.id)}
          >
            {t.label}
            {t.count !== undefined && <span className="count">{t.count}</span>}
          </button>
        ))}
      </div>
      <div
        key={current.id}
        className="tab-panel swap"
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
