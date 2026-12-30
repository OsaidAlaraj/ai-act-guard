import Link from "next/link";
import { AccountAuth } from "../AccountAuth";

export const metadata = { title: "Turn off email notices", robots: { index: false } };

/** The link in a notice email. The button posts, so a mail scanner opening the link changes nothing. */
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;
  if (done) {
    return (
      <AccountAuth title="Email notices">
        <p className="notice-bar auth-notice" role="status">
          If that link was current, these notices are now off. You can check in your account
          settings.
        </p>
        <Link className="btn btn-line" href="/account/settings">
          Account settings
        </Link>
      </AccountAuth>
    );
  }
  if (!token) {
    return (
      <AccountAuth
        title="This link is not complete."
        lead="Use the link in a notice email, or sign in and turn notices off in Settings."
      >
        <Link className="btn btn-main" href="/account/settings">
          Account settings
        </Link>
      </AccountAuth>
    );
  }
  return (
    <AccountAuth
      title="Turn off email notices?"
      lead="You stop getting an email when a change in our legal content touches one of your saved reports."
    >
      <form action="/api/account/unsubscribe" method="post" className="acts">
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="btn btn-main">
          Turn off these emails
        </button>
        <Link className="btn btn-line" href="/account/settings">
          Account settings
        </Link>
      </form>
    </AccountAuth>
  );
}
