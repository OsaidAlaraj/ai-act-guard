import Link from "next/link";
import { Btn, Tick } from "../../brightline/ui";
import { LAW_CONSENT } from "../../server/law-notices";

/** The opt-in for law-change emails: off until the customer switches it on. */
export function LawNotices({ on }: { on: boolean }) {
  return (
    <section>
      <h2>Email notices</h2>
      <form action="/api/account/law-notices" method="post">
        <Tick name="notices" defaultChecked={on} label={LAW_CONSENT.label} />
        <p className="hint">
          {LAW_CONSENT.note} See the <Link href="/privacy">privacy page</Link>.
        </p>
        <div className="acts">
          <Btn small type="submit">
            Save choice
          </Btn>
        </div>
      </form>
    </section>
  );
}
