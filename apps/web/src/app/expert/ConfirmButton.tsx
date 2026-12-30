"use client";

import type { ReactNode } from "react";
import { ask } from "../../brightline/ui";

/** A submit button for what cannot be taken back: it asks in a dialog, by name, first. */
export function ConfirmButton({
  question,
  title = "Are you sure?",
  yes,
  className = "btn btn-line btn-small",
  children,
  action,
}: {
  question: string;
  title?: string;
  /** The words on the button that goes ahead. */
  yes: string;
  className?: string;
  children: ReactNode;
  /** Where the form goes from this button, when not to the form's own action. */
  action?: (form: FormData) => Promise<void>;
}) {
  return (
    <button
      type="submit"
      formAction={action}
      className={className}
      onClick={async (event) => {
        const button = event.currentTarget;
        event.preventDefault();
        if (await ask({ title, text: question, yes, stop: true }))
          button.form?.requestSubmit(button);
      }}
    >
      {children}
    </button>
  );
}
