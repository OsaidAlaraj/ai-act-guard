# T-047: "Get help" on a to-do: a help case between customer and expert

**Type:** Component · **Phase:** Stage A · **Depends on:** T-046 (PR 47, open; this branch is cut from `t-046-accounts` and needs a rebase after it merges), T-008, T-009 · **ADR:** cites adr-001 (the patterns this ticket sets are listed in Decisions; no other ticket inherits them yet, so no new ADR)

| Started    | Completed |
| ---------- | --------- |
| 2026-12-25 |           |

## Decisions the owner has not made (defaults chosen, owner to confirm)

| #   | Question                         | Default used in this ticket                                                                                                                                                                                                                                                                                                                | Status                 |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| O1  | Who is the partner lawyer?       | Nobody is named in the product. The person who replies is called "an expert on our team", never "lawyer", because the expert role is not a verified lawyer role (`packages/db/src/site.ts`: `admin` or `expert`). Any signed-in staff member can take a case. A lawyer's name or credit needs written consent (requirements, "Lawyer credit text"). | open, owner to confirm |
| O2  | Who can see a case?              | The customer who opened it and signed-in staff. What staff see: company, tool, to-do asked about, note, messages, files and **a copy of the report as it was** (answers and any page link the customer gave). Never the customer's email. The terms say all this before sending. No sharing by link.                                         | open, owner to confirm |
| O3  | How long are files kept?         | Files stop being served **90 days after Delivered** (checked in every file read, so no purge job is needed for the promise) and are then deleted; messages stay until the customer deletes them or the account. Customers can delete a file or withdraw a whole request at any time. One constant feeds code and text.                      | open, owner to confirm |
| O4  | Upload limits                    | PDF and Word (.docx) only, known by their bytes; **4 MiB** each, one file per request (the host's request limit is 4.5 MB); the customer may add 5 files and 8 MiB per case, the expert has the rest of 8 files and 16 MiB. 10 MB needs a host setting or object storage first.                                                             | open, owner to confirm |
| O5  | Terms and privacy text           | Draft, shown before sending and as a paragraph on the privacy page, marked "draft, for lawyer review". No agreement, no client relationship, no payment. Exact wording is in `lib/help.ts`, from the legal review.                                                                                                                          | open, owner to confirm |
| O6  | Where files are stored           | In the database (base64, like `site_images`) for the prototype. EU object storage before real customers.                                                                                                                                                                                                                                  | open, owner to confirm |
| O7  | Virus scanning                   | None exists in the repo; "existing scanner rules" are only type-from-bytes and size limits (`read-document.ts`). A deny-list for active content is added; it is not a scanner and no screen says a file is "safe". A real scanner is needed before real customers.                                                                           | open, owner to confirm |
| O8  | Does the expert get an email?    | No. Only the customer is emailed, as asked. Staff see "customer replied" in the help list.                                                                                                                                                                                                                                                 | open, owner to confirm |
| O9  | Idle cases                       | No expiry for a case that is never delivered (its files stay until the customer withdraws it). Owner to set a limit.                                                                                                                                                                                                                       | open, owner to confirm |
| O10 | Payment                          | None anywhere. A request only. A later ticket (not yet written) adds price and terms after O1 and O5.                                                                                                                                                                                                                                      | decided by the owner   |
| O11 | Is an expert's reply "advice"?   | A disclaimer cannot decide that. A lawyer must settle duties, confidentiality and insurance before real customers. Until then every reply screen says "general information, not legal advice".                                                                                                                                              | open, owner to confirm |
| O12 | Who may mark a to-do "Delivered" | Any staff member. For to-dos that say a lawyer must check, Delivered is explained as "does not mean the rule is met"; a verified-lawyer role (and restricting acceptance to it) is a follow-up.                                                                                                                                             | open, owner to confirm |

## Goal

A signed-in customer reading their report presses "Get help" on a to-do, picks what they need
(the report's own to-dos, or "Something else"), may add a note and one PDF or Word file, and sends
a **request only**. A help case opens, status **New**, visible on the customer's `/account` and in
a new "Help requests" page of the expert console. An expert accepts it, asks questions, replies
with files, and moves it through **Accepted, In progress, Delivered**. Messages and files go both
ways inside the case. The customer is emailed a link to the dashboard when an expert replies (the
first reply and any reply after ten quiet minutes; no message text in the email). A customer who is
not signed in is told to save the report to an account first (the existing offer); a case needs an
owner. After sign-in the customer reopens the saved report from the dashboard and presses
"Get help" there.

## Acceptance criteria

Each oracle is RED on the current tree (Verification records the output).

- **C1** — The choices in "What do you need help with?" are exactly the report's to-dos (`tasksOf`, in that order) plus "Something else" (the one named exception); the server accepts a to-do of that report and refuses any other text; "Something else" needs words; a note is at most 2,000 characters · oracle: `apps/web/src/server/help-request.test.ts` "the document types", `e2e/help.spec.ts` test 1.
- **C2** — Sending opens a case with status New, visible in the customer's `/account` and in the expert console; no payment field or price text exists on the screen or in any help string · oracle: `packages/db/src/help.test.ts` "is visible to its owner and to experts", `help-request.test.ts` "never uses a word…", `e2e/help.spec.ts` test 1.
- **C3** — A case is visible only to its owner and to signed-in staff. Another customer, a signed-out visitor and a customer cookie on an expert route get nothing (404 / 401 / redirect) for the case, its messages and each file, including a file requested by its real id; a file id works only inside its own case. A customer's view never carries the expert's email or the acceptor; an expert's view never carries the customer's id or email · oracle: `help.test.ts` "keeps every file of it away…", "never shows a customer who the expert is…", "round-trip their bytes…", `e2e/help.spec.ts` tests 1 and 2.
- **C4** — Statuses are New, Accepted, In progress, Delivered; only staff move a case, one step forward, never back or skipping; two experts accepting at once yield one winner, remembered; a customer has no status control and the customer's call to the expert route is refused · oracle: `help.test.ts` "statuses", `e2e/help.spec.ts` tests 1 and 2.
- **C5** — Messages go both ways in order with their author; empty or over 4,000 characters is refused; a case holds 200 messages, of which the customer may write 100, so the expert can always answer; text is shown as text, never as markup · oracle: `help.test.ts` "messages", `e2e/help.spec.ts` test 1 (an `<img onerror>` message shows literally and runs nothing).
- **C6** — Attachments: type decided by the bytes (PDF, or a zip with `word/document.xml`), never by name; 4 MiB accepted, 4 MiB + 1 refused; empty and damaged zips refused without an error; PDFs with active names (`/JavaScript /JS /Launch /EmbeddedFile /AA /RichMedia /XFA`, also written with `#xx` escapes or inside a compressed stream) refused; an `/OpenAction` that is an action (a plain page destination is fine), `/Encrypt` and a PDF that cannot be looked into (a filter outside the usual image, scan and text filters: Flate, DCT, JPX, CCITT, JBIG2, ASCII85, ASCIIHex, RunLength, LZW) refused, while a photo or scan in those is accepted; every object stream is opened; one unpacking budget of 32 MiB for the whole file (PDF streams or Word entries, so many small streams cannot add up), refused as unreadable; Word files: every `.rels` file is read, deflated or not; binary stream data that merely spells a marker is not refused; Word files with macros, embeddings, ActiveX or an external template refused; stored name is plain, short and safe; bytes are read raw (never as text) with a size limit; the file name travels as `encodeURIComponent` in `x-file-name`, decoded safely (a bad escape or a huge name falls back, never a 500); a download is always `attachment`, with the type the bytes proved, `nosniff`, `sandbox` and `private, no-store` (the global security header in `next.config.ts` would drop a route's own `sandbox`, so the two file routes get their own entries there); case, customer and site totals; no uploads to a Delivered case · oracle: `apps/web/src/server/help-file.test.ts`, `help.test.ts` "attachments", `e2e/help.spec.ts` tests 1 to 3.
- **C7** — The customer is emailed on an expert reply, with its own subject ("New reply to your Keel help request"), a link to `/account`, no message text, no token, no banned wording, and the "not legal advice … does not make you a client" lines; claimed once per ten quiet minutes by one conditional update (two replies at once send one mail) and released if sending fails; reply mails have their own per-address limit and share only the site-wide daily allowance with sign-in mails; a closed or failed mail never fails the reply and the claim is released; reply mail is six an hour per address · oracle: `help-request.test.ts` "the reply email", `apps/web/src/server/help.test.ts` (injected mailer and clock), `packages/db/src/help.test.ts` "the notice to the customer", `e2e/help.spec.ts` test 1 (asserts the subject, so a sign-in mail cannot satisfy it).
- **C8** — A customer holds at most 10 unfinished cases, also when requests arrive together; the site at most 500 unfinished cases and 1 GiB of files; delivering frees a place; a customer can withdraw a case and delete only their own uploads; caps hold when requests arrive together (on Neon's connection pool this needs row and advisory locks, not only a transaction) · oracle: `help.test.ts` "holds at most ten…", "stops at the site's ceiling…", "is withdrawn by its owner…".
- **C9** — Retention: an expired file is unreachable at once, by list and by id, for customer and expert; exactly 90 days is still kept; the purge deletes the bytes and marks the case "files removed"; undelivered cases' files never expire; messages stay · oracle: `help.test.ts` "retention".
- **C10** — Deleting the account deletes its cases, messages and files, and no one else's · oracle: `help.test.ts` "deleting an account".
- **C11** — Every status has a label and a sentence; every help string (terms, labels, mail, privacy paragraph) passes `findBannedWording` and names no price; the terms say draft, request only, no client relationship, not legal advice, what the expert sees; the person who replies is never called "lawyer" · oracle: `help-request.test.ts` "what the customer is told".
- **C12** — Every help route, found from the route files, for every method: refuses another site (`cross-site` and `same-site`, with JSON, PDF, octet-stream or no body type, and an `Origin` from elsewhere when `Sec-Fetch-Site` is absent), refuses a form-style body, and answers 401 when nobody is signed in; uploads accept exactly `application/octet-stream`; an expert's cookie opens no customer route and a customer's no expert route (e2e) · oracle: `apps/web/src/app/api/help.routes.test.ts`.
- **C13** — The migration matches the schema (`drizzle-kit generate` produces no further change) and `pnpm verify` and the help e2e spec are green · oracle: commands in Evidence.

**Done when:** every oracle is green with command + output in Evidence; `pnpm verify` green;
`pnpm exec playwright test e2e/help.spec.ts` green; every reviewer verdict recorded below.

## Research

- The existing queue (`packages/db/src/cases.ts`) holds assessments sent to an expert, one row per
  check, ownerless, answered by parts. A help case has an owner, a thread and files and a
  different lifetime, so it is a new set of tables. **Reused:** the store pattern, the expert
  session (`currentExpert`, `apps/web/src/server/expert.ts`), the console nav
  (`apps/web/src/app/expert/ConsoleShell.tsx:55`), the customer session (`currentCustomer`,
  `apps/web/src/server/account.ts:9`), `sendMail` (`server/mail.ts`), the limiter
  (`server/limit.ts`), `savedReportFrom` (`server/saved-report.ts`).
  `proven — matches packages/db/src/customers.ts:15 (store pattern)`.
- **Document types come from the producer:** `tasksOf(flow, result)`
  (`apps/web/src/components/report/model.ts:211`), the section the PDF also prints. The server
  derives the list again from the report sent with the request, so a typed value cannot be forged.
  `proven — matches model.ts:211`.
- **Uploads:** `readDocument` (`read-document.ts:92`) decides type from bytes and limits size, but extracts text
  and caps at 2 MB; attachments are stored, not read. `readLimited` (`read-page.ts:109`) turns the
  body into UTF-8 text, which corrupts bytes (adversary probe: `504b0304fffe8000` came back
  `504b0304efbfbd…`), so a byte-returning reader is added. Vercel accepts request bodies up to
  4.5 MB by default and returns non-streamed responses up to 4.5 MB
  (https://vercel.com/docs/functions/limitations), hence 4 MiB and one file per request.
  `novel — validated via https://vercel.com/docs/functions/limitations` and the red tests.
- **Active content:** a plain byte search for `/JS` flagged 27 of 60 harmless random 10 MB PDFs
  and missed `/J#61vaScript` and a script inside a compressed stream (security review probe). The
  check therefore reads names outside streams, decodes `#xx`, inflates flate streams with an output
  limit, and refuses what it cannot look into. It is a deny-list, not a scanner (O7).
- No cron exists (`apps/web/vercel.json` only sets the region), so the promise rests on the
  expiry check inside every file read, with a physical purge when a list is read.
- Legal: no provision and no engine logic. Legal wording and copy came from the
  legal-claims review (below); there is no knowledge-base id to cite for "request only" text.

## Technical Plan

- **db (`packages/db`)**: tables in `schema.ts`, migration `0005_*.sql` generated by
  `drizzle-kit generate` (not run on any database):
  - `help_cases` — `id` (uuid text pk), `customer_id` → `customers` (cascade), `report_id`,
    `created_at`, `updated_at`, `company`, `tool`, `document_type`, `note`, `input` (report copy),
    `status`, `accepted_by`, `delivered_at`, `notified_at`, `files_removed_at`.
  - `help_messages` — `id`, `case_id` (cascade), `author` (`customer|expert`), `author_name`
    (staff email, empty for the customer; never sent to a customer), `body`, `created_at`.
  - `help_files` — `id`, `case_id` (cascade), `uploaded_by`, `uploader` (staff email, never sent
    to a customer), `name`, `kind` (`pdf|docx`), `bytes`, `data` (base64), `created_at`.
  - `help.ts`: `helpStore(db, limits = HELP_LIMITS)`; `HELP_STATUSES`, `HELP_LIMITS`
    (`openCases 10`, `siteOpenCases 500`, `messages 200`, `customerMessages 100`,
    `messageChars 4000`, `caseFiles 8`, `customerFiles 5`, `caseBytes 16 MiB`,
    `customerBytes 8 MiB`, `siteBytes 1 GiB`, `fileDays 90`, `noticeMinutes 10`). Customer
    methods take the owner id and select named columns only; expert methods exist separately
    (`listForExperts`, `getForExpert`, `messagesForExpert`, `addMessageAsExpert`,
    `addFileAsExpert`, `fileForExpert`, `filesForExpert`, `setStatus`, `notifyAddress`). `open`,
    `setStatus`, `claimNotice` and every cap run as one transaction or one conditional update, so
    parallel requests cannot pass a cap or both win. Every file read applies the 90-day expiry
    itself; `purgeExpiredFiles` deletes bytes and sets `files_removed_at`.
    `proven — matches packages/db/src/customers.ts` for the pattern; transactions
    `novel — driven via help.test.ts` (parallel cases).
  - `index.ts` exports it; `customerStore.deleteCustomer` is unchanged (the cascade does it).
- **web server** (`apps/web/src/server`): `help-request.ts` (`documentChoices`, `helpRequestFrom`,
  `helpReplyMail`), `help-file.ts` (`checkAttachment`, `MAX_ATTACHMENT_BYTES`, `readBytesLimited`,
  `fileResponse`, `decodeFileName`), `help.ts` (`notifyCustomer` with an injected mailer, clock and
  site: claims, sends, releases on failure, never throws; `createReplyLimiter`, six an hour per
  address; limiters keyed by customer or expert id). Before any count, `open`, `addMessage*` and
  `addFile*` take `pg_advisory_xact_lock` (site caps) and `select … for update` on the customer or
  case row, because Neon runs five connections and a plain transaction does not serialise them
  (security probe: 12 parallel opens against a cap of 10 gave 10 on PGlite and would not on Neon).
  `next.config.ts` gets header entries for the two file download routes (`sandbox`), since the
  global security header replaces a route's own.
- **routes** (`apps/web/src/app/api`), each: same-origin check, content type, then session, then
  case, one answer "404" for "not yours" and "not there": customer `help/route.ts` (POST request),
  `help/[id]/route.ts` (DELETE withdraw), `help/[id]/messages/route.ts` (GET, POST),
  `help/[id]/files/route.ts` (POST raw bytes, name in `x-file-name`),
  `help/[id]/files/[fileId]/route.ts` (GET, DELETE); expert `expert-help/[id]/messages/route.ts`,
  `expert-help/[id]/files/route.ts`, `expert-help/[id]/files/[fileId]/route.ts`,
  `expert-help/[id]/status/route.ts`. `novel — driven via e2e/help.spec.ts`.
- **UI** (existing Keel tokens, no restyle; impeccable pass on each screen):
  `components/report/GetHelp.tsx` (button on each to-do, dialog with select, note, file, terms),
  wired in `ReportScreen.tsx` (`Todo`); `app/account/page.tsx` list "Your help requests";
  `app/account/help/[id]/page.tsx` (status and its sentence, thread, reply, files, withdraw);
  `app/expert/(console)/help/page.tsx` and `help/[id]/page.tsx`; nav entry in `ConsoleShell.tsx`.
  States: accounts closed (no button), signed out (save offer plus one sentence), sending, sent,
  file refused (request kept, file not added), full, too many, empty list, Delivered, files
  removed. Status as words, never colour alone; no scores, badges or seals.
- **copy**: `lib/help.ts` holds `HELP_COPY` (terms, button, thread line), `STATUS_LABEL` and
  `STATUS_SAYS` keyed by `HelpStatus`, `HELP_OTHER`, `HELP_PRIVACY`, built from
  `HELP_LIMITS.fileDays`; `site/defaults.ts` privacy page gets the draft paragraph and the
  sections it makes untrue are corrected: "What we keep", "Sign-in emails", "How long we keep it".
  A privacy page an admin has already edited keeps its text: updating it is a release step.

### Wording (from the legal-claims review; `findBannedWording` run on every string by test)

- Terms: "Draft terms, for lawyer review. This is a request only. Sending it does not order
  anything, form a contract or make you a client of Keel or of any lawyer. A person from our expert
  team may reply, ask a question or decline, and we promise no reply time, so do not wait for us if
  you have a deadline. Keel's report is an indicative assessment, not legal advice. Replies here
  are general information, not legal advice; before you act, ask a lawyer you have engaged
  yourself. Our experts can see your company and tool name, a copy of this report, your messages
  and your files. During the prototype, use invented details only."
- Statuses: New "sent. Nobody has picked it up yet"; Accepted "an expert has picked up your request.
  This does not make you their client"; In progress "an expert is working on a reply"; Delivered
  "the expert has finished replying. It does not mean the rule is met or the to-do is done."
- Thread line: "Replies are written by a person on our expert team. General information, not legal
  advice."
- Mail: subject "New reply to your Keel help request"; "There is a new reply to your help request.
  Sign in to read it: {site}/account. For your privacy, this email does not include the reply. Keel
  gives an indicative assessment, not legal advice. A reply to a help request does not make you a
  client of Keel or of a lawyer."

## Blast radius

- **Signature / call sites** → `ConsoleShell.tsx` nav (one entry; its test `labels.test.ts` and the
  expert e2e spec still pass), `ReportScreen.tsx` `Todo` (one prop; `ReportScreen.test.tsx`),
  `app/account/page.tsx` (new section; `e2e/account.spec.ts`), `site/defaults.ts` privacy text
  (privacy page tests). `customerStore.deleteCustomer`: no signature change; behaviour now also
  removes help data through the cascade (tested, C10).
- **Schema / data change** → three new tables, migration `0005` (`CREATE TABLE` only, no drops).
  Readers: `helpStore` only. Run on Neon only by the owner on deploy. Schema snapshot check.
- **Architecture** → `pnpm arch`: db imports nothing new; the engine is untouched; no model SDK.
- **Irreversible sink** → (1) the migration on Neon (owner, on deploy; adds tables; tests use
  PGlite and never read `DATABASE_URL`, `.claude/rules/db.md`). (2) Email: reply mails only after a
  signed-in expert posts in a case; one per case per 10 minutes, own per-address limit, shares the
  250 a day with sign-in mails; test mode keeps mail in memory only off Vercel and with loopback
  links (`mailMode`, `mail.ts:20`); not staged: a real Brevo send. (3) Files and messages in the database,
  bounded per case, per customer and per site (above), removed by retention, withdrawal or account
  deletion. (4) No model call, no payment, no outbound fetch.
- **Untrusted input** → note, messages, file names, file bytes, the expert's text. Rendered by React
  as text; no `dangerouslySetInnerHTML`; never given to a model. Files are never parsed beyond the
  type and active-content check, never executed; served only as downloads with a fixed type,
  `nosniff`, `sandbox`, `private, no-store`; the header file name is cleaned of control and
  direction characters. The mail holds only a link from `AAG_SITE_URL`.
- **Access control** → store signatures (owner id first); routes check session then case; staff
  identity columns are never selected for customers (key-set test).
- **Legal content** → no provision; banned-wording scan over every new string; privacy text a draft.
- **UX** → report To do, dialog, `/account`, `/account/help/[id]`, expert help list and case;
  keyboard and screen-reader path for the dialog (focus in, Escape out, focus back).
- **Rate limits** → per customer or expert id (not IP): requests 5, messages 30, uploads 20,
  downloads 120 an hour for customers (staff: messages 120, uploads 60); replies mail 6 per address an hour.

## Verification (specify-first)

- **Red oracles** are written and were run before any feature code. They are **left uncommitted**
  because the pre-commit hook runs `pnpm verify` (which includes vitest) and refuses a red commit,
  and `--no-verify` is not allowed; they are committed with the code that makes them green.
  - `pnpm exec vitest run packages/db/src/help.test.ts apps/web/src/server/help-request.test.ts apps/web/src/server/help-file.test.ts apps/web/src/app/api/help.routes.test.ts`
    → `Test Files 4 failed`: `Cannot find module './help'`, `'./help-file'`, `'../lib/help'`
    (modules absent) and, on its own assertion, `help.routes.test.ts > exist for both parties:
expected 0 to be greater than or equal to 8`.
  - `e2e/help.spec.ts`: cannot run on the current tree (Playwright type-checks it and the modules
    it shares with the unit tests are absent; adversary run: `Failed to type check`). Its red
    "the page has no Get help button" is recorded in Evidence once the skeleton modules exist.
  - The first build step adds each module as a skeleton that throws, so every unit assertion is
    seen failing on its own before it passes (recorded in Evidence).
- **Commands:** `pnpm verify`; `pnpm exec playwright test e2e/help.spec.ts`;
  `pnpm exec stryker run --mutate "packages/db/src/help.ts,apps/web/src/server/help-file.ts,apps/web/src/server/help-request.ts"`.

## Review record (Phase 2)

- Third pass (adversary, second run): BREAKS (evidence), repaired: a type error in a test
  (`Uint8Array<ArrayBuffer>`); e2e test 3 matched two `status` and two `alert` elements (the
  report screen's empty status and Next's route announcer), now matched by text; five wrong stores
  passed every unit test (expert list carrying the customer id, expert file list ignoring expiry,
  a purge that only marked, no 8-file cap, no locks), now each has a test, and the locks have a
  race test on a real pooled PostgreSQL (`help.race.test.ts`, runs when `AAG_TEST_PG` names a
  local database and never Neon) plus a check that the lock statements are written; `/OpenAction`
  with a page destination and photo filters are accepted, an action is refused; `releaseNotice(id,
  previous)` restores the previous notice time; citations `read-document.ts:92`, `mail.ts:20`,
  `customers.ts:15` corrected.

- ticket-planner: 10 gaps → names, limits, flow, tombstone, tags, deferrals added above.
- security second pass: 3 high (route checks only on POST and without a no-session check; caps need locks on Neon; CSRF matrix missing non-JSON types), 5 medium (global CSP drops `sandbox`; deflated Word fixtures and `.rels`; unpacking budget; reply-mail oracles; header file-name encoding) → all adopted above and in the tests.
- ticket-adversary: BREAKS (plan). Evidence: e2e sign-in helpers could not pass (a new address gets
  no mail; expert helper returned early); file leak between customers passed every unit test; PDF
  deny-list wrong both ways; 10 MB over the host's 4.5 MB limit; `readLimited` corrupts bytes;
  customer could lock the expert out; reply-mail test passed on the sign-in mail; late uploads to
  a Delivered case vanished; no expert upload method. All repaired above and in the tests; the
  design (tables, separate routes, store-level authorisation) was not what broke, so the
  one-retry pivot was not needed. Re-run of the adversary on this revision: see Evidence.
- security-reviewer: 9 findings (all adopted above: size, scanning, e2e mail subject, staff
  identity columns, O2 text, retention enforced on read, separate mail limiter and claim, races
  and ceilings, missing oracles → C6, C7, C8, C12).
- legal-claims-reviewer: 5 findings (expert not "lawyer", Delivered wording, real terms text,
  privacy page made untrue, 90-day promise) and O11, O12 → adopted above.

## Evidence

Commands run in the worktree on branch claude/t-047-help-case-f3013e. Evidence tag: proven by running.

- Red first (before the build, 2026-12-2x): the four new store/server test files failed with
  "Cannot find module"; `help.routes.test.ts` failed with "expected 0 to be greater than or
  equal to 8" (no routes). Both are recorded in the commit history of the red files' first runs.
- Gate: `pnpm verify` exit 0: **Test Files 70 passed (70); Tests 789 passed | 1 skipped (790)**.
  The skip is `packages/db/src/help.race.test.ts` (needs `AAG_TEST_PG`, a local PostgreSQL).
  **Not run here:** the race test; its address guard (local host only, never DATABASE_URL's value)
  is tested in both directions in the same file and runs.
- E2E: `pnpm exec playwright test e2e/help.spec.ts --timeout=240000`: **3 passed (1.7m)** (customer
  asks, expert replies, customer is told; stranger, other customer and wrong-role cookies see
  nothing; a refused file does not cost the request).
- Mutation: `pnpm exec stryker run --mutate "packages/db/src/help.ts,apps/web/src/server/help-file.ts,apps/web/src/server/help-request.ts"`:
  **All files 74.74%** (help.ts 91.89, help-request.ts 71.64, help-file.ts 65.07 at 93f9d12; rerun on the final checker: **78.98** (126 survived, 33 timed out, 23 no coverage; `pnpm exec stryker run --mutate apps/web/src/server/help-file.ts`); break line 60).
  178 survived, 15 no coverage; most are in `help-file.ts` zip parsing and PDF scanning. help-file.ts
  is now above the 70 mark.
- Post-build reviews of 93f9d12: design APPROVE; a11y 4 findings (note label, focus after send,
  dialog focus return, no status after reply) fixed; security 2 high + 1 medium + 1 low; correctness
  10 findings; adversary third pass BREAKS (checker false refusals and holes, weak lock oracle,
  race-test guard, notify can throw). All adopted and fixed in the follow-up commit; each has a
  test: `help-file.test.ts` "hiding active content…" and "harmless files are not refused…",
  `help.test.ts` "site-wide daily mail allowance", "a failing database while telling",
  "serialising the caps" (counts the lock calls per method), `help-request.test.ts` "a body that is
  not a request", `help.race.test.ts` guard.
- Not re-run after the fixes: the security, correctness and adversary reviewers (their findings were
  repaired and tested; a clean re-review is **open**). The a11y fixes were not checked in a browser
  by a reviewer; the impeccable pass was not run on the new screens.
- **Known limit of the attachment checker (decision: stop adding patterns).** It is a deny-list over
  the bytes, not a PDF parser or a virus scanner (O7). Four review rounds each found a new crafted
  file it accepts (a stream keyword written inside a string, an object stream with no `/Type`,
  objects defined twice, a URL spelling `/S/GoTo`) and ordinary files it refuses (a title with
  `/JS `, a GoTo open-action kept in a compressed object stream). The promise to customers and
  staff is therefore only "checked for the usual hazards", never "safe"; staff are told on the case
  page that files are not scanned. **Follow-up ticket (not started): a real parser or scanner
  (pdf.js or an external service), run off the request path with a timeout, before real
  customers.** Until then no more patterns are added to this file.

## Decisions

- Own tables rather than extending `cases`: that one is a row per assessment, ownerless, answered
  by parts.
- The report is copied into the case so the expert sees what the customer saw; the copy stays if the
  customer deletes the saved report, and the privacy text says so; withdrawing the request deletes
  it.
- Customer and expert routes are separate (`/api/help`, `/api/expert-help`), not one route that
  guesses the caller: a browser can hold both cookies.
- The mail carries no message text: a mail outlives the case; the dashboard is where it is read.
- Patterns set here: authorisation by store signature, files as base64 in the database, expiry
  checked in the read. If a second ticket reuses them, they become an ADR then.

## Left (to be updated at close)

- O1 to O12 above, owner to confirm.
- Real storage, scanning and a verified-lawyer role before real customers (no ticket yet).
- A price and a payment step: not started by owner's decision.
- Rebase after PR 47 merges.
- Attachment checker: replace the deny-list with a real parser or scanner (see Evidence, known limit).

## Outcome

Built: help case store and migration 0005 (not run on any database), request rules, attachment
checker, customer and expert routes, "Get help" dialog on a to-do, `/account` list and case page,
expert console list and case page with status buttons, draft terms and privacy wording. Gates and
counts are under Evidence. Open: O1 to O12, a clean re-review, mutation score of help-file.ts,
impeccable pass, the race test on a real PostgreSQL, rebase after PR 47, T-053 slot merge.


## Merged into all-features

Migration renumbered to `0006_complete_titania.sql` (SQL identical to the old `0005_tidy_salo.sql`): three CREATE TABLE and three ADD CONSTRAINT foreign keys, additive only. Not run on Neon. Not published; waiting for the layout decision. Known limit O7 (attachment checker is a deny-list) stays a follow-up.
