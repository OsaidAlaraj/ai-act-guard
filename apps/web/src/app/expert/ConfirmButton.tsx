"use client";

import type { ReactNode } from "react";

/** A submit button for what cannot be taken back: it asks by name first. */
export function ConfirmButton({
  ask,
  className,
  children,
  action,
}: {
  ask: string;
  className: string;
  children: ReactNode;
  /** Where the form goes from this button, when not to the form's own action. */
  action?: (form: FormData) => Promise<void>;
}) {
  return (
    <button
      type="submit"
      formAction={action}
      className={className}
      onClick={(event) => {
        if (!window.confirm(ask)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
