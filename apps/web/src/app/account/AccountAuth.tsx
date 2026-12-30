// A customer page for someone who is not signed in: the grain on one side, the form on the other.
import type { ReactNode } from "react";
import { Auth } from "../../brightline/auth";
import "./bl-account.css";

export function AccountAuth({
  title,
  lead,
  pick = false,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  /** Offer the choice between the customer and the expert sign-in. */
  pick?: boolean;
  children?: ReactNode;
}) {
  return (
    <Auth who="customer" pick={pick}>
      <h1 id="auth-title" tabIndex={-1}>
        {title}
      </h1>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </Auth>
  );
}
