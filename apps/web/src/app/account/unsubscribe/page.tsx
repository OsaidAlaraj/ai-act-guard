import { AuthWindow } from "../../../components/app/AuthWindow";
import Link from "next/link";

import "../../keel-question.css";
import "../../keel-help.css";
import "../../keel-account.css";

export const metadata = { title: "Turn off email notices", robots: { index: false } };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;
  return (
    <AuthWindow where="Email notices">
      <section className="keel-saved">
        <h1>Email notices about changes</h1>
        {done ? (
          <p className="keel-account-card" role="status">
            If that link was current, these notices are now off. You can check in your account
            settings.
          </p>
        ) : token ? (
          <>
            <p>Stop the emails about changes that touch your saved reports?</p>
            <form action="/api/account/unsubscribe" method="post">
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="keel-btn keel-btn--primary">
                Turn off these emails
              </button>
            </form>
          </>
        ) : (
          <p>Use the link in a notice email, or sign in and turn notices off in Settings.</p>
        )}
        <p>
          <Link href="/account/settings">Account settings</Link>
        </p>
      </section>
    </AuthWindow>
  );
}
