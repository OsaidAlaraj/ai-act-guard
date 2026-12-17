"use client";

import type { ReactNode } from "react";

/** A submit button for what cannot be taken back: it asks by name first. */
export function ConfirmButton({
  ask,
  className,
  children,
}: {
  ask: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(event) => {
        if (!window.confirm(ask)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
