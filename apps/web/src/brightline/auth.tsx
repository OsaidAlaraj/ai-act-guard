// A screen for someone who is not signed in: the grain on one side, the form on the other.
import Link from "next/link";
import type { ReactNode } from "react";
import { Glow } from "./glow";
import { Solid, type SolidName } from "./icons";
import { Wordmark } from "./ui";

const ART = {
  customer: {
    say: "Keep your reports in one place.",
    points: [
      ["report", "A verdict, a reason and a source per rule"],
      ["mail", "A one-time link, no password"],
      ["shield", "Delete everything whenever you like"],
    ],
  },
  expert: {
    say: "Review cases with the sources in front of you.",
    points: [
      ["inbox", "Cases waiting for a person"],
      ["scale", "Every rule with its provision"],
      ["shield", "Invited experts only"],
    ],
  },
} as const satisfies Record<
  string,
  { say: string; points: readonly (readonly [SolidName, string])[] }
>;
export function Auth({
  who,
  pick = true,
  children,
}: {
  who: keyof typeof ART;
  pick?: boolean;
  children: ReactNode;
}) {
  const art = ART[who];
  return (
    <div className="auth">
      <header className="auth-art">
        <Glow />
        <Wordmark />
        <div>
          <p className="auth-say">{art.say}</p>
          <ul>
            {art.points.map(([icon, text]) => (
              <li key={text}>
                <Solid name={icon} />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <div className="auth-in">
          {pick && (
            <nav className="auth-pick" aria-label="Who is signing in">
              <Link href="/account" aria-current={who === "customer" ? "page" : undefined}>
                Your account
              </Link>
              <Link href="/expert/sign-in" aria-current={who === "expert" ? "page" : undefined}>
                Expert sign in
              </Link>
            </nav>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
