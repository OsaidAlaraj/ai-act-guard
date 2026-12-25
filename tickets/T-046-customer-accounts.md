# T-046: Customer accounts and a saved-reports dashboard

**Type:** Component · **Phase:** Stage A · **Depends on:** T-044, T-049 · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-25 |           |

## Goal

A customer who has seen their report can keep it: "Save to my account", or "Continue without an
account". The PDF button asks for an email (and always offers "Just download"). The address becomes
an account; saved reports show on `/account` only after the customer opens a sign-in link sent to
that address. Delete a report, sign out, delete the account. Accounts stay closed (no offer is
shown) until a mail key is set.

## Acceptance criteria

- **C1** — The report is shown first; saving is offered under it and "Continue without an account" hides the offer and downloads the PDF without asking · oracle: `e2e/account.spec.ts` test 1.
- **C2** — The PDF button asks for an email and "Just download" downloads without one · oracle: `e2e/account.spec.ts` test 2.
- **C3** — A typed address gives no access and cannot add to an account: nothing is listed or filed until the emailed link is opened; the link works once · oracle: `e2e/account.spec.ts` test 3, `packages/db/src/customers.test.ts` "opens an account only through an unused, unexpired link, once" and "gives a session only to an address that opened its link".
- **C4** — A customer sees only their own reports; delete report and delete account remove the data · oracle: `packages/db/src/customers.test.ts`, `e2e/account.spec.ts` test 3.
- **C5** — Saved counts equal the report's own headline (not the engine's 43 including the scope row) · oracle: `apps/web/src/server/saved-report.test.ts` (red: expected 43 to be 42).
- **C6** — Mail: closed without a key; Brevo call carries the key only in a header; test mail is readable only in test mode · oracle: `apps/web/src/server/mail.test.ts`.
- **C7** — A customer holds at most 50 reports, the site at most 20,000 accounts · oracle: `packages/db/src/customers.test.ts` "saves a report once, and refuses a customer's 51st".

**Done when:** every oracle is green; `pnpm verify` is green; `pnpm e2e` account spec is green;
reviewer verdicts recorded below.

## Technical Plan

- **db:** tables `customers`, `customer_links`, `customer_sessions`, `saved_reports`, migration
  `0004_spicy_chat.sql`; `customerStore`. Only token hashes are stored. `proven — matches packages/db/src/log.ts (store pattern)`.
- **web server:** `server/mail.ts` (Brevo REST, test mode), `account-tokens.ts`, `account.ts`,
  `saved-report.ts`, `account-guard.ts`; routes under `app/api/account/*`. Own tables, not Better Auth: staff stay separate from customers. `novel — driven via e2e/account.spec.ts`.
- **screens:** `components/report/SaveReport.tsx` in `ReportScreen`; `/account` and `/account/open`
  in the existing glass window. The open page asks for a click so a mail scanner does not use the link up. No scores, badges or seals.
- **privacy:** draft text for accounts and Brevo added to the defaults.

## Blast radius

- **Schema / data change** → four new tables, migration 0004 (`CREATE TABLE` only); readers: `customerStore` only. A database already holding an admin-edited privacy page keeps its old text until an admin updates it.
- **Irreversible sink** → (1) the migration on Neon: run only on deploy, adds tables, drops nothing. (2) Email: one sign-in mail per request, limited to 3 per address and 20 per caller per hour; the mail holds a link and no answers. Not staged: a real Brevo send (no key yet). (3) Deleting an account cascades to its reports, links and sessions; guard tested in both directions.
- **Untrusted input** → the typed email is validated by a regular expression and lowercased; the saved flow goes through `restore` and is worked out again; nothing is rendered as HTML; links are built from `AAG_SITE_URL`, never the Host header.
- **Legal content** → no new provisions; banned wording checked in the mail text (`account-tokens.test.ts`).
- **UX** → report screen (offer, email form), `/account` (sign-in, list, empty, expired link, deleted), `/account/open`.

## Verification

`pnpm verify`; `pnpm exec playwright test e2e/account.spec.ts`.

## Left

- Real Brevo account, key and verified sender: the owner creates them and pastes the key in `.env.local` and in Vercel.
- Privacy text is a draft; real customer emails need the lawyer's look (prototype rule: invented data only).
- A report saved with an address waits in its sign-in link: if the link runs out unused, the report is gone and the customer finishes the check again.
- The privacy text says Brevo is an EU service and gets no answers: the owner checks Brevo's data-processing terms before launch.
- Mail limits live in memory (per process): 3 per inbox and 20 per caller an hour, 250 a day for the site; accounts stay closed on the live site until a key, a sender, a real `AAG_SITE_URL` and `AAG_TRUSTED_IP_HEADER` are all set.
- On a 375 px screen the report's top bar cuts off "Download PDF" (existing, not part of this ticket).

## Review findings fixed

Security: a typed address could plant reports in a verified account (now pending in the link); test mail reachable in production (now refused on Vercel or with a public link); mail-bomb and plus-address limits; timing leak on sign-in (`after()`); unbounded form bodies. Correctness: delete-account with an ended session; reopening started a new check id; decline hid saving for every check; stale "Saved" after a changed answer. Accessibility and design: field border contrast, focus after each step, named list buttons, durations from one constant.
