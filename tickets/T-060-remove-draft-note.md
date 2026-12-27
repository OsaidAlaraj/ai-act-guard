# T-060: remove the draft note from the privacy and terms pages

**Type:** Small change · **Phase:** design · **Depends on:** none · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-26 |           |

## Goal

The privacy and terms pages no longer show "Draft. A lawyer will review this text…", and their date
line no longer says "Draft of". Asked for by the owner on 2026-12-26.

Extended the same day: every note to ourselves leaves the public text (privacy, terms, "Get help") and
is kept here instead.

## Notes to ourselves (not shown on the site)

Accepted by the owner as open before real customers: no lawyer has reviewed any of these texts.

- Privacy, "Who is responsible": company name, address, registration number and privacy contact email.
- Terms, "Who provides the service": company name, address, registration number (section removed).
- Privacy, legal basis for each purpose (section "Why we may use it" removed): running the check,
  keeping records to improve the tool and stop abuse, and answering messages.
- Privacy, names, countries and the safeguard for any transfer outside the European Union.
- Privacy, retention periods.
- Privacy, the change-notice wording and the help-request wording need a lawyer to confirm them.
- "Get help" terms need a lawyer's review.

## Acceptance criteria

- **C1** — `/privacy` shows no "A lawyer will review this text" · oracle: `e2e/landing.spec.ts`
  "the privacy page shows no draft note, and the contact form refuses an empty message"

- **C2** — no exported page default or help text carries a draft, lawyer or bracketed note · oracle:
  `apps/web/src/site/internal-notes.test.ts`

## Technical Plan

- **What:** `apps/web/src/site/defaults.ts` (web): `status` is empty, `updated` reads "Last updated …".
- **Why it works:** both pages render the note only when `doc.status` is non-empty.
- **Proven:** matches `apps/web/src/app/privacy/page.tsx` (`{doc.status && …}`).

## Blast radius

- A page already published from the page editor keeps its own saved `status` and `updated`; this
  change edits the defaults only.

## CI flake fixed with this change

`e2e/help.spec.ts` "the customer is told" failed once in CI (run 52001404953): the latest mail was
still the sign-in link. Cause: `getByText` also matches the text inside the reply's text box, so the
test could go on before the request had answered. Driven: with a 4 s delay before `notifyCustomer`
the old test failed with the same two subjects, and the new one (waits for the message in the thread)
passed. The delay was removed afterwards. No product code changed.
