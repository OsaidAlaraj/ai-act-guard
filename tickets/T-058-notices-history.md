# T-058: Email notices (contact form, law changes) and public page edit history

**Type:** Component · **Phase:** Stage A · **Depends on:** T-046, T-051 · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-26 | 2026-12-26 |

## Goal

The owner is told by email that a contact message arrived. A signed-in customer who opted in is told
by email when a change in our legal content touches a saved report (the email T-051 left out, its
choice D). An admin can see who changed a public page or uploaded a picture, and when.

## Acceptance criteria

- **C1** — A stored contact message makes at most one email per clock hour to `AAG_NOTICE_EMAIL`,
  with a console link and nothing the visitor typed; unset means no mail; a mail failure changes
  neither the stored message nor the answer · oracle: `apps/web/src/server/notices.test.ts`,
  `apps/web/src/app/api/contact/route.test.ts`.
- **C2** — Law notices go only to customers who opted in (off by default), can be turned off on
  `/account` and by a link that needs no sign-in · oracle: `apps/web/src/server/law-notices.test.ts`,
  `packages/db/src/notices.test.ts`.
- **C3** — The run is safe to repeat (no second mail for the same change), capped per run and per day,
  and a failed send is tried again later · oracle: `law-notices.test.ts`.
- **C4** — The trigger answers only with the `CRON_SECRET` bearer token; unset means it does not
  exist · oracle: `apps/web/src/app/api/cron/law-notices/route.test.ts`.
- **C5** — Publishing, undoing, resetting a page and uploading a picture are recorded with the
  admin's address and time, listed on `/expert/website`; only an admin can do or see it · oracle:
  `apps/web/src/app/expert/admin-actions.test.ts`.
- **C6** — In the running app: opt in, trigger, one mail, unsubscribe; a contact message mails the
  owner · oracle: `e2e/notices.spec.ts`.

**Done when:** every oracle is green, `pnpm verify` is green, reviewer verdicts are recorded.

## Technical Plan

- **db** — migrations after 0008, additive only: `mail_notices` (claim ledger), three nullable
  columns on `customers` (consent time, consent wording version, unsubscribe token), `site_edits`.
  `proven — matches packages/db/src/schema.ts` table patterns.
- **contact notice** — claimed with a row keyed by the clock hour, so it holds across server
  instances; sent with `after()` once the message is stored. `proven — matches
  apps/web/src/app/api/account/sign-in/route.ts`.
- **law notice** — `GET /api/cron/law-notices`, run daily by Vercel Cron (`apps/web/vercel.json`), so
  a new content version is picked up within a day of a deploy. Each (customer, report, current state
  of what the report rests on) is claimed in one insert before the mail is sent.
- **history** — the page write and its history row are one transaction.

## Blast radius

- **Schema** — new tables and nullable columns only; readers of `customers` select named columns or
  ignore extra ones.
- **Irreversible sink** — email. Guards: mail closed unless configured; test mode in tests; hour slot
  (contact); consent, ledger, per-run and per-day caps (law). Not staged: a real Brevo send. Migrations
  on Neon run on deploy (owner).
- **Untrusted input** — no visitor or customer text goes into any email. The unsubscribe token is
  matched as a whole value.
- **Legal content** — none added. Consent and privacy wording are drafts for a lawyer.
- **UX** — a checkbox form on `/account`, `/account/unsubscribe`, a table on `/expert/website`.

## Decisions

- **Notice address:** an explicit environment value, not the admin accounts. An admin can add admins,
  so "all admins" would widen who is mailed without anyone choosing it.
- **Trigger:** a scheduled, authenticated request. Rejected: on server start (runs on every cold
  start, unauthenticated by nature), a button someone must remember to press.
- **At opt-in** the changes already shown on `/account` are recorded as told, so the first run does
  not mail old news.
- A send that fails releases its claim. If Brevo accepted a mail but the answer timed out, the next
  run can send it again; a lost notice was judged worse than that rare repeat.

## Evidence

Red before implementation (`pnpm exec vitest run` on the six new or changed test files):
`Test Files 6 failed (6) | Tests 3 failed | 1 passed (4)` (four files: module not found; history:
`siteStore(...).edits is not a function`; contact notice: nothing queued).

Green on the whole tree:

```
$ pnpm verify
Test Files  100 passed (100)
     Tests  1121 passed | 1 skipped (1122)
$ pnpm exec vitest run apps/web/src/app/api/account/law-notices
     Tests  2 passed (2)
$ pnpm exec playwright test e2e/notices.spec.ts
  2 passed (3.1m)
```

Each commit then passed the pre-commit `pnpm verify` on its own files. With another test run loading
the machine, the first commit was refused by time limits in two existing tests (PDF under 8 s; a
10 s database set-up hook in the to-do route test) and passed once the machine was quiet. The history
test's own set-up hook was given 60 s.

Not run: the other e2e specs, `pnpm test:mutation`, the reviewer seats, a real Brevo send, a run on
Vercel or Neon, a visual or screen-reader check of the three new screen parts.

## Left

- Lawyer: the consent wording (`LAW_CONSENT`, version `draft-2026-12-26`) and the privacy text.
- No `List-Unsubscribe` header; the link in the body is the way out.
- A privacy page an admin has saved keeps its own list of sections, so the new one must be added there.
- Withdrawing consent clears the date; no history of past consents is kept.
