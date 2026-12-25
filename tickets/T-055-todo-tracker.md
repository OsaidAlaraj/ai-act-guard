# T-055: To-do tracker for a saved report

**Type:** Component · **Phase:** Stage A · **Depends on:** T-046 · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-25 |           |

## Goal

A signed-in customer can follow up the steps of a saved report: each to-do in the report gets an
owner (a name typed as text), a due date, a status (open, in progress, done) and a short note.
Late steps say so in words. Evidence attachments are out of scope (ROADMAP idea; owner, due, status
and note only).

**Merge note, read first:** migration `0005_report_todos.sql` is the next free number after T-046's
`0004`. Another session builds a tools-inventory table in parallel, so its migration will also want
`0005`. Whoever merges second renumbers (file name, `meta/_journal.json` entry, snapshot file
`meta/0005_snapshot.json` regenerated with `drizzle-kit generate`) before the owner runs migrations on
Neon. This branch never touched Neon: tests use PGlite only.

## Acceptance criteria

- **C1** — The to-do keys come from the report's own to-do list (the steps its "To do" tab shows), the same for every scenario; a title keeps its key when the list is reordered; equal titles get distinct keys · oracle: `packages/engine/src/tracker.test.ts` "todoKeys", `apps/web/src/server/report-todos.test.ts` "keys the report's own to-do list".
- **C2** — Values are validated: three statuses, real calendar dates 2000-01-01 to 2100-12-31, owner ≤ 80 and note ≤ 500 characters, no NUL or control characters (owner also no line breaks), nothing else accepted · oracle: `packages/engine/src/tracker.test.ts` "parseTodoValues".
- **C3** — Overdue means not done and due before today; done or undated is never overdue; counts cover every to-do once · oracle: `packages/engine/src/tracker.test.ts` "isOverdue", "isDefaultTodo and summarizeTodos".
- **C4** — One table keyed by (customer, saved report, to-do key); a customer can write and read only through a report they hold; it goes with the report and the account; an untouched to-do stores no row · oracle: `packages/db/src/todos.test.ts`.
- **C5** — API: same-site and JSON only, account session, input limits (body 4,000 bytes, id 100), `null`, `[]`, broken JSON and NUL bodies answer 400 never 500; a key the report does not have is 404; another account gets 404, no session 401; the note is stored as text · oracle: `apps/web/src/app/api/account/todos/route.test.ts`.
- **C6** — The flow works in a browser: add, edit, mark done, overdue shows, another account cannot read or change it · oracle: `e2e/tracker.spec.ts`.

**Done when:** every oracle is green; `pnpm verify` steps are green; mutation score reported for the new pure logic; reviewer verdicts recorded below.

## Technical Plan

- **engine:** `packages/engine/src/tracker.ts`: `todoKeys`, `parseTodoValues`, `isOverdue`, `isDefaultTodo`, `summarizeTodos`. Pure, no clock (today is passed in). `proven — matches packages/engine/src/legal-test.ts (pure module, exported through index.ts)`.
- **db:** table `report_todos` (customer_id, report_id, todo_key, owner, due date, status, note, updated_at); primary key the three ids; composite foreign key to `saved_reports(customer_id, id)` with cascade (constraint named `report_todos_report_fk`, the generated name was over Postgres's 63 characters). `todoStore` in `packages/db/src/todos.ts`. `proven — matches packages/db/src/customers.ts (store pattern)`.
- **web server:** `server/report-todos.ts` (`keyedTasks` works the steps out again from the saved answers with the report's own `tasksOf`, then keys them), `app/api/account/todos/route.ts` (GET, PUT), `mayEdit` limiter. `novel — driven via apps/web/src/app/api/account/todos/route.test.ts`.
- **UI:** `/account/report/[id]` (tracker), a "To-do tracker" link per saved report on `/account`. Existing glass window, `keel-task` cards, `keel-field` and `Button`; no new brand. Each to-do: Owner, Due date, Status (select), Note, a Save button and a polite "Saved." message; a count line in words.

## Blast radius

- **Schema / data change** → new table `report_todos`, migration 0005 (`CREATE TABLE` plus one foreign key; drops nothing); readers: `todoStore` only; schema test in `todos.test.ts`.
- **Irreversible sink** → the migration on Neon: run by the owner on deploy, adds one table. Not staged: any run against Neon. Deleting a saved report or an account cascades to its to-do rows (tested both ways in `todos.test.ts`).
- **Untrusted input** → owner and note are customer text: validated, stored as given, rendered only as React text and form values, never as HTML; the key is checked against the list the report itself gives.
- **Legal content** → none; messages checked with `findBannedWording`.
- **UX** → `/account` (new link), `/account/report/[id]` (list, saving, failed, empty, not found), keyboard: native inputs, labels, status messages with `role="status"`.

## Verification

`pnpm exec vitest run` (new files), `pnpm exec playwright test e2e/tracker.spec.ts`, `pnpm exec stryker run --mutate packages/engine/src/tracker.ts`.

## Evidence

(filled at close)

## Decisions

- Status moves: any status can move to any other (a done step can be reopened), so there is no transition table; the only rule is that the status is one of three.
- Lateness counts from the UTC day of the server; a customer in another time zone sees the change a few hours early or late.
- The key follows the to-do's title, so if a later legal-content version rewords a step, the old note stays stored but is no longer shown. That is accepted for the prototype.
- A to-do whose values are all back to the default (open, no owner, no date, no note) has its row removed.

## Outcome

(filled at close)
