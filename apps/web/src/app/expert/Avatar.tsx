import { initials, personFill } from "./people";

/** A person as a flat coloured circle with white initials; the address is its text alternative. */
export function Avatar({ email }: { email: string }) {
  return (
    <span
      className="desk-av"
      role="img"
      aria-label={email}
      title={email}
      style={{ background: personFill(email) }}
    >
      <span aria-hidden="true">{initials(email)}</span>
    </span>
  );
}

/** People who worked on a case, overlapping by 8px with a white ring. */
export function AvatarStack({ emails }: { emails: readonly string[] }) {
  if (emails.length === 0) return null;
  return (
    <span className="desk-avs">
      {emails.slice(0, 4).map((email) => (
        <Avatar key={email} email={email} />
      ))}
    </span>
  );
}
