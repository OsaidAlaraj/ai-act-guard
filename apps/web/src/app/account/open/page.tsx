import Link from "next/link";
import { AuthWindow } from "../../../components/app/AuthWindow";
import "../../keel-question.css";
import "../../keel-account.css";

export const metadata = { title: "Open your reports", robots: { index: false } };

/** A button, not an automatic sign-in, so a mail scanner opening the link does not use it up. */
export default async function OpenPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <AuthWindow where="Open your reports">
      <section className="keel-saved">
        <h1>Open your reports</h1>
        {token ? (
          <>
            <p>
              This signs you in and shows your saved reports. The link in your email works once.
            </p>
            <form action="/api/account/open" method="post">
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="keel-btn keel-btn--primary">
                Open my saved reports
              </button>
            </form>
          </>
        ) : (
          <p>
            Use the link in your sign-in email, or <Link href="/account">ask for a new one</Link>.
          </p>
        )}
      </section>
    </AuthWindow>
  );
}
