# T-047: "Get help" on a to-do: a help case between customer and lawyer

**Type:** Component · **Phase:** Stage A · **Depends on:** T-046 (PR 47, open; this branch is cut from `t-046-accounts` and needs a rebase after it merges), T-008, T-009 · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-25 |           |

## Decisions the owner has not made (defaults chosen, owner to confirm)

| #   | Question                         | Default used in this ticket                                                                                                                                                                                                       | Status                 |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| O1  | Who is the partner lawyer?       | Nobody is named anywhere in the product: "a lawyer from our expert team". Any signed-in expert (`staff`) can take a case. No lawyer's name or credit until written consent (requirements, "Lawyer credit text").                  | open, owner to confirm |
| O2  | Who can see a case?              | Only the customer who opened it, and signed-in experts (all staff roles). The expert never sees the customer's email, only company, tool and the messages. Nobody else, no link sharing.                                          | open, owner to confirm |
| O3  | How long are files kept?         | 90 days after the case is Delivered, then the files are deleted (messages stay until the customer deletes the account). Deleting the account deletes everything at once. One constant (`HELP_LIMITS.fileDays`) feeds code and text. | open, owner to confirm |
| O4  | Upload limits                    | PDF and Word (.docx) only, known by their bytes; 10 MB each; 8 files and 20 MB per case. Files that can run something (PDF JavaScript/Launch/embedded file, Word macros) are refused.                                             | open, owner to confirm |
| O5  | Terms and privacy text           | A short draft shown before sending, and a draft paragraph on the privacy page, both marked "draft, for lawyer review". No agreement is formed; the request is not a contract; no payment.                                         | open, owner to confirm |
| O6  | Where files are stored           | In the database (base64, like `site_images`) for the prototype. Real storage (object storage in the EU) before real customers.                                                                                                   | open, owner to confirm |
| O7  | Virus scanning                   | None exists in the repo ("existing scanner rules" are type from bytes, size and unpack limits in `read-document.ts`). The deny-list above is the stand-in; a real scanner is needed before real customers.                       | open, owner to confirm |
| O8  | Does the lawyer get an email?    | No. Only the customer is emailed (as asked). The expert sees "customer replied" in the help list.                                                                                                                                 | open, owner to confirm |
| O9  | Who deletes expired files (when) | Lazily: expired files are removed whenever the help list is read, by the expert console or a customer. No scheduled job exists on Vercel yet.                                                                                     | open, owner to confirm |
| O10 | Payment                          | None, anywhere. A request only. A later ticket adds price and terms once O1 and O5 are decided.                                                                                                                                   | decided by the owner   |

## Goal

A signed-in customer reading their report presses "Get help" on a to-do, picks what they need
(the report's own to-dos, or "Something else"), optionally adds a note and a PDF or Word file,
and sends a **request only**. A help case opens, status **New**, visible on the customer's
`/account` and in a new "Help requests" page of the expert console. The lawyer accepts it, asks
questions, replies with files, and moves it through **Accepted, In progress, Delivered**. Messages
and files go both ways inside the case. Each lawyer reply emails the customer a link to the
dashboard (no message text in the email). A customer who is not signed in is offered the existing
"Save to my account" first, because a case needs an owner.

## Acceptance criteria

Each oracle is RED on the current tree (Verification records the output).

- **C1** — The choices in "What do you need help with?" are exactly the report's to-dos, in report order, plus "Something else" (the one named, annotated exception); the server accepts a to-do of that report and refuses any other text; "Something else" needs words; a note is at most 2,000 characters · oracle: `apps/web/src/server/help-request.test.ts` "the document types", `e2e/help.spec.ts` test 1.
- **C2** — Sending opens a case with status New; it appears in the customer's `/account` and in the expert console; no payment field or price text exists on the screen or in any help string · oracle: `packages/db/src/help.test.ts` "is visible to its owner and to experts", `help-request.test.ts` "never uses a word…", `e2e/help.spec.ts` test 1.
- **C3** — A case is visible only to its owner and to signed-in experts: another customer, a signed-out visitor and a customer cookie on an expert route get nothing (404 / 401 / redirect), for the case, its messages and each file; a file id works only inside its own case; the expert never sees the customer's email · oracle: `help.test.ts` "belongs to the customer who opened it", `help.test.ts` "round-trip their bytes", `e2e/help.spec.ts` tests 1 and 2.
- **C4** — Statuses are New, Accepted, In progress, Delivered; only an expert moves a case, one step forward, never back or skipping; the acceptor is remembered; a customer has no status control and the customer's call to the expert route is refused · oracle: `help.test.ts` "statuses", `e2e/help.spec.ts` tests 1 and 2.
- **C5** — Messages go both ways in order, with their author; empty or over 4,000 characters is refused; a case holds 200 messages; message text is shown as text, never as markup · oracle: `help.test.ts` "messages", `e2e/help.spec.ts` test 1 (an `<img onerror>` message shows literally and runs nothing).
- **C6** — Attachments: type decided by the bytes (PDF, or a zip with `word/document.xml`), never by name; 10 MB accepted, 10 MB + 1 refused; empty refused; PDFs with `/JavaScript`, `/JS`, `/Launch`, `/EmbeddedFile` and Word files with `vbaProject.bin` refused; the stored file name is a plain, short, safe name; download is always `attachment` with the detected type and `nosniff`; a case holds 8 files and 20 MB · oracle: `apps/web/src/server/help-file.test.ts`, `help.test.ts` "stop at the file count and the byte total", `e2e/help.spec.ts` test 3.
- **C7** — The customer is emailed on a lawyer reply: a link to `/account`, no message text, no token, no banned wording, "not legal advice" line; sent at most once per case per 10 minutes; a failed or closed mail never fails the reply · oracle: `help-request.test.ts` "the reply email", `e2e/help.spec.ts` test 1.
- **C8** — A customer holds at most 10 unfinished cases (delivering one frees a place); rate limits per caller on requests, messages and uploads · oracle: `help.test.ts` "holds at most ten…".
- **C9** — Retention: files go 90 days after Delivered (exactly 90 days kept, 90 days + 1 ms removed), messages stay, undelivered cases' files never expire, other cases untouched · oracle: `help.test.ts` "retention".
- **C10** — Deleting the account deletes its cases, messages and files, and no one else's · oracle: `help.test.ts` "deleting an account".
- **C11** — Every status has a label, and every string a customer sees about help (terms, labels, mail) passes `findBannedWording`; the terms text is marked draft · oracle: `help-request.test.ts` "what the customer is told".
- **C12** — The new migration matches the schema and `pnpm verify` and `pnpm e2e` (help spec) are green · oracle: `packages/db` snapshot check (`drizzle-kit check`) and the commands in Evidence.

**Done when:** every oracle is green with command + output in Evidence; `pnpm verify` green;
`pnpm exec playwright test e2e/help.spec.ts` green; every reviewer verdict recorded below.

## Research

- Existing queue (`packages/db/src/cases.ts`) holds assessments sent to an expert, one row per
  check, answered by parts. It has no owner, no messages and no files; a help case is a new kind of
  thing that belongs to a customer. **Reuse:** the store pattern (`caseStore`), the expert session
  (`currentExpert`, `server/expert.ts`), the console shell and nav (`ConsoleShell.tsx`), the
  customer session (`currentCustomer`, `server/account.ts`), the mail module (`server/mail.ts`,
  test mode), the limiters (`server/limit.ts`, `account-guard.ts`), `readLimited`, and
  `savedReportFrom` for the report snapshot. `proven — matches packages/db/src/cases.ts`,
  `apps/web/src/server/account.ts`.
- **Document types come from the producer:** `tasksOf(flow, result)` in
  `apps/web/src/components/report/model.ts` (the same section the PDF prints). The server derives
  the allowed list from the saved report with the same function, so a typed value cannot be forged
  and a rename in the producer changes both ends. `proven — matches model.ts tasksOf`.
- **Uploads (T-008):** `read-document.ts` decides type from bytes and limits sizes, but it extracts
  text and caps files at 2 MB; attachments are stored, not read, so the type check is reused in
  spirit and a new `help-file.ts` adds the 10 MB limit and the active-content deny-list. No virus
  scanner exists (O7). `novel — driven via help-file.test.ts` (fixtures: a hand-built stored zip).
- No cron or job runner exists (`apps/web` has no `vercel.json` cron), hence lazy purge (O9).
- Legal: this ticket adds no provision and no legal logic. The only legal-adjacent text is the
  disclaimer "not legal advice" and the draft terms; there is no knowledge-base id to cite.

## Technical Plan

- **db (`packages/db`)**: new tables in `schema.ts`, migration `0005_*.sql` (generated, not run):
  - `help_cases` — `id` (uuid text, pk), `customer_id` → `customers` (cascade), `report_id`,
    `created_at`, `updated_at`, `company`, `tool`, `document_type`, `note`, `input` (snapshot of the
    saved report so the lawyer sees what the customer saw even if they delete the report),
    `status` (`new|accepted|in-progress|delivered`), `accepted_by`, `delivered_at`, `notified_at`.
  - `help_messages` — `id`, `case_id` → cascade, `author` (`customer|expert`), `author_name`
    (expert's email, never shown to the customer; shown as "Lawyer"), `body`, `created_at`.
  - `help_files` — `id`, `case_id` → cascade, `uploaded_by`, `name`, `kind` (`pdf|docx`), `bytes`,
    `data` (base64 text), `created_at`.
  - `help.ts`: `helpStore(db, limits)` with customer methods that always take the customer id
    (`forCustomer`, `getForCustomer`, `messagesForCustomer`, `addMessageAsCustomer`,
    `addFileAsCustomer`, `fileForCustomer`, `filesForCustomer`) and expert methods (`listForExperts`,
    `getForExpert`, `messagesForExpert`, `addMessageAsExpert`, `fileForExpert`, `filesForExpert`,
    `setStatus`, `markNotified`), plus `open`, `purgeExpiredFiles`. `HELP_STATUSES`, `HELP_LIMITS`
    (`openCases 10`, `messages 200`, `messageChars 4000`, `caseFiles 8`, `caseBytes 20 MB`,
    `fileDays 90`). Authorisation lives in the store signature: a customer method without the
    owner's id does not exist. `proven — matches packages/db/src/customers.ts (store pattern)`.
- **web server**: `server/help-request.ts` (`documentChoices`, `helpRequestFrom`, `helpReplyMail`),
  `server/help-file.ts` (`checkAttachment`, `MAX_ATTACHMENT_BYTES`), `server/help.ts` (acting
  customer or expert, per-caller limits, mail debounce, lazy purge). Routes, each checking the
  same-origin header and the right session first:
  - customer: `POST /api/help` (request: opens the case, saves the report to the account if it is
    not saved yet), `GET|POST /api/help/[id]/messages`, `POST /api/help/[id]/files`,
    `GET /api/help/[id]/files/[fileId]`;
  - expert: `POST /api/expert-help/[id]/messages`, `POST /api/expert-help/[id]/files`,
    `GET /api/expert-help/[id]/files/[fileId]`, `POST /api/expert-help/[id]/status`.
    `novel — driven via e2e/help.spec.ts`.
- **web UI** (existing Keel tokens, no restyle; impeccable pass per screen): `components/report/
GetHelp.tsx` (button on each `Todo` item, a dialog with the select, note, file, the draft terms
  and "Send request"); `/account` gets a "Your help requests" list and `/account/help/[id]` (status,
  thread, reply form, files); expert console gets "Help requests" in the nav, `/expert/help` and
  `/expert/help/[id]` (case summary, thread, reply with file, buttons "Accept this request",
  "Mark in progress", "Mark delivered"). A signed-out customer sees the existing save offer with one
  extra sentence. States: closed accounts (no button), signed out, sending, sent, error (file
  refused, full, too many), empty list, Delivered, files removed. Statuses show as words, never
  colour alone; no scores, badges, seals.
- **copy**: `lib/help.ts` holds `HELP_COPY` (terms draft, labels), `STATUS_LABEL` keyed by
  `HelpStatus`, `HELP_OTHER`; privacy page default gets one draft paragraph (the database keeps an
  admin-edited privacy text until an admin updates it).
- **mail**: reuses `sendMail`; mode `closed` returns false and changes nothing for the case.

## Blast radius

- **Schema / data change** → three new tables, migration `0005` (`CREATE TABLE` only, no drops).
  Readers: `helpStore` only. Run on Neon only by the owner on deploy. Schema snapshot test.
  `customerStore.deleteCustomer` now also removes help data through the cascade (tested, C10).
- **Irreversible sink** → (1) the migration on Neon (owner, on deploy; adds tables). (2) Email: one
  mail per lawyer reply, at most one per case per 10 minutes, plus the existing per-address and
  site-wide limits; holds a link and no message text; not staged: a real Brevo send. (3) Files and
  messages stored in the database (growth guarded by per-case, per-customer and site-wide limits
  below) and deleted by retention or account deletion. (4) No model call, no payment, no outbound
  fetch.
- **Untrusted input** → customer note, messages, file names and file bytes, and the lawyer's text.
  Text is rendered by React as text; no `dangerouslySetInnerHTML`; never given to a model. Files are
  never parsed beyond the type check, never executed, served only as `attachment` with
  `x-content-type-options: nosniff`, a fixed content type and `content-security-policy: sandbox`.
  The mail holds only a link built from `AAG_SITE_URL`.
- **Access control** → by construction (store signature takes the owner id) and by route (session
  first, case lookup second, one answer for "not yours" and "not there": 404).
- **Legal content** → none. Banned-wording scan over every new string.
- **UX** → report To do, dialog, `/account`, `/account/help/[id]`, expert help list and case page;
  keyboard and screen-reader path for the dialog (focus in, Escape out, focus back).
- **Site-wide ceilings** → 500 help cases, 20,000 files; requests 5, messages 30, uploads 20 per
  caller per hour.

## Verification (specify-first)

- **Red oracles** — written and run before any feature code, and **left uncommitted** because the
  pre-commit hook runs `pnpm verify` (which includes vitest) and would refuse a red commit, and
  `--no-verify` is not allowed. They are committed with the code that makes them green.
  - `pnpm exec vitest run packages/db/src/help.test.ts apps/web/src/server/help-request.test.ts apps/web/src/server/help-file.test.ts`
    → 3 files failed (module absent): `Cannot find module './help-file'`, `'../lib/help'`,
    and `./help` (db). The red is "module absent" for now; the first thing the build does is add
    each module as a skeleton that throws, so the assertions are seen failing on their own before
    they pass (recorded in Evidence).
  - `e2e/help.spec.ts` is red because the app has no "Get help" button (recorded in Evidence).
- **Commands:** `pnpm verify`; `pnpm exec playwright test e2e/help.spec.ts`;
  `pnpm exec stryker run --mutate "packages/db/src/help.ts,apps/web/src/server/help-file.ts,apps/web/src/server/help-request.ts"`.

## Evidence

(Filled during the build.)

## Decisions

- Own tables rather than extending `cases`: `cases` is one row per assessment, ownerless, answered by
  parts; a help case has an owner, a thread and files and a different lifetime.
- The report is snapshotted into the case so the lawyer sees what the customer saw.
- Customer and expert routes are separate (`/api/help`, `/api/expert-help`) rather than one route
  that guesses who is calling: a browser can hold both cookies.
- Email without message text: a mail is a copy that outlives the case; the dashboard is the
  place to read.

## Left (to be updated at close)

- O1 to O9 above, owner to confirm.
- Real storage and scanning before real customers.
- Merging after PR 47; rebase this branch then.

## Outcome

(Filled at close.)
