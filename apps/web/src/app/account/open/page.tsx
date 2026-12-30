import Link from "next/link";
import { Auth } from "../../../brightline/auth";
import { Btn } from "../../../brightline/ui";

export const metadata = { title: "Open your reports", robots: { index: false } };

/** A button, not an automatic sign-in, so a mail scanner opening the link does not use it up. */
export default async function OpenPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <Auth who="customer" pick={false}>
      {token ? (
        <>
          <h1>Open your reports</h1>
          <p className="lead">
            This signs you in on this device and shows your saved reports. The link in your email
            works once.
          </p>
          <form action="/api/account/open" method="post">
            <input type="hidden" name="token" value={token} />
            <Btn kind="main" type="submit">
              Open my saved reports
            </Btn>
          </form>
        </>
      ) : (
        <>
          <h1>This link is not complete.</h1>
          <p className="lead">Use the link in your sign-in email, or ask for a new one.</p>
          <Link className="btn btn-main" href="/account">
            Ask for a new link
          </Link>
        </>
      )}
    </Auth>
  );
}
