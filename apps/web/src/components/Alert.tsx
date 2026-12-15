import type { ReactNode } from "react";

/** An error, in the page's own language: a soft card with a mark, announced as it appears. */
export function Alert({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p className="alert" role="alert" {...(id ? { id } : {})}>
      <span aria-hidden="true">!</span>
      {children}
    </p>
  );
}
