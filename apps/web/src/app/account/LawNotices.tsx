import { LAW_CONSENT } from "../../server/law-notices";

/** The opt-in for law-change emails: unticked until the customer ticks it. */
export function LawNotices({ on }: { on: boolean }) {
  return (
    <section aria-labelledby="law-notices">
      <h2 id="law-notices">Email notices</h2>
      <form
        action="/api/account/law-notices"
        method="post"
        className="keel-account-card keel-account-form"
      >
        <p>
          <label>
            <input type="checkbox" name="notices" defaultChecked={on} /> {LAW_CONSENT.label}
          </label>
        </p>
        <p className="keel-muted">
          {LAW_CONSENT.note} See the <a href="/privacy">privacy page</a>.
        </p>
        <button type="submit" className="keel-btn keel-btn--secondary">
          Save choice
        </button>
      </form>
    </section>
  );
}
