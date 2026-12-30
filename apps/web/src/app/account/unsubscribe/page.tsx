import Link from "next/link";
import { Auth } from "../../../brightline/auth";
import { Btn } from "../../../brightline/ui";

export const metadata = { title: "Turn off email notices", robots: { index: false } };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;
  return (
    <Auth who="customer" pick={false}>
      {done ? (
        <>
          <h1>Notices are off.</h1>
          <p className="lead" role="status">
            If that link was current, these notices are now off. You can check in your account
            settings.
          </p>
          <Link className="btn btn-line" href="/account/settings">
            Open settings
          </Link>
        </>
      ) : token ? (
        <>
          <h1>Turn off email notices?</h1>
          <p className="lead">
            You stop getting an email when a change in our legal content touches one of your saved
            reports.
          </p>
          <form action="/api/account/unsubscribe" method="post" className="acts">
            <input type="hidden" name="token" value={token} />
            <Btn kind="main" type="submit">
              Turn off these emails
            </Btn>
            <Link className="btn btn-line" href="/account">
              Keep them
            </Link>
          </form>
        </>
      ) : (
        <>
          <h1>This link is not complete.</h1>
          <p className="lead">
            Use the link in a notice email, or sign in and turn notices off in Settings.
          </p>
          <Link className="btn btn-main" href="/account/settings">
            Open settings
          </Link>
        </>
      )}
    </Auth>
  );
}
