import Link from "next/link";
import { AccountAuth } from "../AccountAuth";
import { LINK_MINUTES, SESSION_DAYS } from "../../../lib/account-constants";

export const metadata = { title: "Open your reports", robots: { index: false } };

/** A button, not an automatic sign-in, so a mail scanner opening the link does not use it up. */
export default async function OpenPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <AccountAuth
        title="This link is not complete."
        lead="Open it again from the email, or ask for a new one."
      >
        <Link className="btn btn-main" href="/account">
          Ask for a new link
        </Link>
      </AccountAuth>
    );
  }
  return (
    <AccountAuth
      title="Open your reports"
      lead={`This signs you in on this device for ${SESSION_DAYS} days and shows your saved reports. The link in your email works once, within ${LINK_MINUTES} minutes. If it has been used or has run out, you can ask for a new one.`}
    >
      <form action="/api/account/open" method="post">
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="btn btn-main">
          Open my saved reports
        </button>
      </form>
      <p className="mini-links">
        <Link href="/account">Ask for a new link</Link>
      </p>
    </AccountAuth>
  );
}
