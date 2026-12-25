# T-051: Track: tell a customer which saved reports the law has changed

**Type:** Component · **Phase:** Stage A · **Depends on:** T-046 (PR 47, unmerged; this branch is cut
from it) · **ADR:** creates adr-007 (the saved snapshot format) · cites adr-001

Numbering note: the owner's brief called this "T-048" (WORK-ITEMS row T-051 is this ticket; the row T-048 is the expert-UI ticket), but `tickets/T-048-ui-expert.md` already exists and
T-050 is taken on `origin/t-050-home-menu-story`; this ticket is T-051. It is step 8 ("Track") of the
how-it-works page.

| Started    | Completed |
| ---------- | --------- |
| 2026-12-25 | 2026-12-25 |

## Goal

A customer who saved a report is told on `/account`, report by report, whether the law content has
changed in a way that touches it, and why, in plain words: which rule now gives a different answer
(Applies / Doesn't apply / Can't tell yet), which cited article changed its wording or its date. A
report the changes do not touch says so quietly. "Check again" opens the saved answers in the check so
the customer sees the current result and saves it over the old one; the notice then goes. No email in
this ticket (choice D). No score, badge or seal; the page says "not legal advice".

## Acceptance criteria

- **C1** — A saved report records, beside `knowledge_version`, a snapshot taken from the engine's own
  output on the counted rules: per rule its verdict, its own `appliesFrom` (the date the report shows, which comes from engine constants) and the provisions it cites, and per provision a
  fingerprint of its text, its date (`appliesFrom`) and whether it binds · oracle:
  `apps/web/src/server/saved-report.test.ts` "records a snapshot of every counted rule" and
  `packages/db/src/customers.test.ts` "keeps the snapshot and replaces it when the same check is saved
  again".
- **C2** — `changesSince(snapshot, answers)` names a rule as changed when its verdict differs, when its own `appliesFrom` differs, when
  any provision it cites has a different fingerprint, or when the rule is new or gone. The set of
  rules is read from `evaluateFullRules` and from the snapshot, never typed; a rule id renamed in
  the engine shows as gone + new (fails closed) · oracle: `packages/engine/src/changes.test.ts`
  "flags a changed verdict", "flags a changed date and a changed wording", "flags a renamed rule",
  and "nothing changed means nothing flagged" (the neighbour that must NOT fire).
- **C3** — Coverage derived from the producer: for every provision the engine cites for a scenario,
  changing that provision (text, then date, then `binding`) flags at least one rule; the scenario set is
  `FULL_SCENARIOS` and the provision list is `PROVISIONS_2026_11` · oracle:
  `packages/engine/src/changes.test.ts` "every cited provision, changed, flags a rule".
- **C4** — A report with no usable snapshot, at any version, is shown as "made before changes were tracked: check again", never as unchanged · oracle:
  `apps/web/src/server/tracking.test.ts` "untracked".
- **C5** — What the customer sees: only the words Applies / Doesn't apply / Can't tell yet
  (`VERDICT_WORD`); dates as "2 December 2027"; changed articles named with `sourceLabel`, each marked binding law or guidance, and "applies from" for dates; no banned
  wording, no number that rates a report · oracle: `apps/web/src/server/tracking.test.ts` "uses only
  the verdict words and no banned wording" (runs `findBannedWording` over every string the notice can produce: for every scenario, every change kind (wording, date, binding, gone source; verdict, date, new, gone rule), the headline, the page line and the untracked line).
- **C6** — In the running app, an invented report saved with `knowledge_version` 2026.09 and an
  old fingerprint shows the notice; "Check again" then "Save" clears it; an unchanged report shows no
  notice · oracle: `e2e/account-track.spec.ts`.
- **C7** — Accounts stay isolated: the notice is computed from the signed-in customer's own rows only
  · oracle: `e2e/account-track.spec.ts` (second customer sees none) and the existing
  `packages/db/src/customers.test.ts` isolation test stays green.

**Done when:** every oracle is green with its command and output in Evidence; `pnpm verify` is green;
the e2e account-track spec is green; every reviewer verdict is recorded.

## Research

Every bullet is `proven — matches` the file named in it; the 43/93/78 counts are in Evidence E1.

- Version today: `LEGAL_CONTENT_VERSION = "2026.11"` (`packages/engine/src/knowledge/aia-2026-11.ts:7`),
  already saved per report: `saved_reports.knowledge_version` (`packages/db/src/schema.ts:217`), set
  by `savedReportFrom` (`apps/web/src/server/saved-report.ts:27`). A version string cannot say *why*:
  the engine ships one knowledge base, so the old text is not there to compare with.
- The engine's rule list: `FULL_RULES` (43 rows incl. `2-scope`); the report counts 42 (`countedRules`,
  `countedRules`, `apps/web/src/components/report/model.ts:21`). Citations per result include answer-dependent ones
  (`cite`, `packages/engine/src/full/rules.ts:939`), so the snapshot takes `o.citations`, not
  `FULL_RULES[].provisionIds`.
- The saved row holds the answers (`input`), so the current verdicts are re-computed by the same
  `restore` → `evaluateFullRules` path the dashboard-to-check "Open" button uses.
- Knowledge-base rows are never edited in place (`packages/db/CLAUDE.md`); a new version is a new
  `LEGAL_CONTENT_VERSION` plus changed provisions in the engine's knowledge files.

## Technical Plan

Decisions (see Decisions): Choices A snapshot, B compare, C screen, D email out (letters, so they are not confused with requirement decisions D1–D15).

- **engine** `packages/engine/src/changes.ts` (new, exported from `index.ts`), pure, no `node:crypto`:
  a private `hash(text)` (cyrb53; a source's date and binding flag are compared as stored values, so a change names which of wording, date or binding moved),
  `snapshotOf(obligations, lookup = PROVISIONS_2026_11, version = LEGAL_CONTENT_VERSION, nameOf?)` →
  `{ version, rules: {id: {verdict, cites[]}}, sources: {id: {fp, from}} }`, and
  `changesSince(snapshot, answers, lookup = PROVISIONS_2026_11)` → `{ rules: RuleChange[], sources:
  SourceChange[] }` where `RuleChange = {ruleId, kind: verdict|source|cites|date|new|gone, from?, to?, fromDate?, toDate?}` and
  `SourceChange = {id, title, kinds: (wording|date|binding|gone)[], fromDate?, toDate?, ruleIds}`. Scope row `2-scope` is
  left out the way the report leaves it out (bounded, reasoned exclusion: it is not one of the counted
  rules). The hash is the public-domain cyrb53 (two 32-bit multiply-xor lanes, 53 bits out), chosen because it is pure and
  has no Node import; it is a change detector, not a security hash. `novel — driven via E2 (the compare idea, with a copy of this hash) and the red tests C2/C3 (the real module)`.
- **db** `packages/db/src/schema.ts` + migration `packages/db/migrations/0005_<generated by drizzle-kit>.sql` (0004 is the latest, `ls packages/db/migrations`): `saved_reports.rule_snapshot text not
  null default ''` (JSON; empty = saved before tracking). `NewSavedReport` gains `ruleSnapshot`.
  `proven — matches packages/db/src/schema.ts:204` (same table, same pattern as `input`).
- **web server** `apps/web/src/server/saved-report.ts` fills `ruleSnapshot` from `snapshotOf(countedRules(...))`.
  `apps/web/src/server/tracking.ts` (new; `proven — matches apps/web/src/server/saved-report.ts` pure-function pattern): `trackingOf(row)` → `{ status: "same"|"affected"|"untracked", ... }` and
  the plain-language lines; pure functions over `changesSince` + `VERDICT_WORD`.
- **screen** `/account` list item (`apps/web/src/app/account/page.tsx`): above the actions, a block
  "Our legal content changed since you saved this" with the version pair, one line per changed rule
  (rule name, `Applies → Doesn't apply`, then "Check again for the reason and source"; when the current result's review level is not automatic, also "Our review rules suggest a lawyer should look at this") and one line per changed article (date moved from…to / wording
  changed), "Check again" (the existing Open behaviour) and "not legal advice". A page-level line
  counts affected and untracked reports in words ("2 of your 3 saved reports are touched by changes; 1 cannot be compared"), no chart.
  Unchanged: one muted line "Checked against 2026.11: nothing changed for this report". Through the
  impeccable skill and the glass-window styles in `keel-account.css`.
- **re-save:** `saveReport` already upserts the same `(customer, id)` row with all fields
  (`packages/db/src/customers.ts:50-52`), so saving again replaces the snapshot. `proven — matches
  packages/db/src/customers.ts:50-52`.

## States of a saved report (one table, no overlap)

| Saved row | Shown |
| --- | --- |
| snapshot ok, nothing changed | one muted line "Checked against <version>: nothing changed for this report." |
| snapshot ok, something changed | the notice (affected) |
| no usable snapshot (empty, malformed, or a pending link issued before this ticket), whatever the version | "Made before changes were tracked, so we cannot compare it. Check again to start tracking." (a same-version report is not declared unchanged: our own corrections change content inside one version, e.g. commit de6322c moved AIA-Art6-1's date under 2026.11) |

## Blast radius

- **Schema / data change** → `saved_reports` gains one column; migration 0005 (`ALTER TABLE ... ADD
  COLUMN ... DEFAULT ''`, drops nothing); readers: `customerStore.reports/report`, `/account` page,
  the pending report stored in `customer_links.pending_report` (its JSON gains `ruleSnapshot`; links
  already issued lack it, so `ruleSnapshot` is optional on read) ; schema snapshot test updated.
- **Signature change** → `NewSavedReport` (db) and `savedReportFrom` (web): call sites are
  `apps/web/src/app/api/account/save/route.ts`, `sign-in` route, tests (enumerated with grep at
  Phase 3 per `.claude/rules/symbol-deletion.md`; nothing is deleted or renamed).
- **Irreversible sink** → (1) the migration on Neon runs only on deploy (adds a column; named for the
  owner); tests use PGlite via `createTestDb()` and `playwright.config.ts` refuses to start when `DATABASE_URL` is set (a blank `DATABASE_URL` env
  entry made the T-046 spec "the PDF asks for an email" fail twice on this tree and pass without it, so the guard is a throw)
  so the e2e server can never open Neon (guard; the existing `packages/db` tests already refuse a
  `DATABASE_URL`). (2) The e2e spec sends sign-in mail in `test` mode only (kept in memory, read at
  `/api/account/test-mail`; `mailMode()` is `closed` on Vercel); at most 3 mails per run. (3) The e2e
  seeding route `/api/account/test-seed` (backdates the signed-in customer's snapshot) answers only
  when `mailMode()==='test'`; tested both ways: fires in test mode, 404 when closed. No email notice,
  no model call, no network. Not staged: any real Brevo send (choice D).
- **Untrusted input** → the saved `input` JSON is restored through the existing `restore`; the
  snapshot is parsed with a strict shape check and ignored (treated as untracked) when malformed;
  nothing is rendered as HTML.
- **Legal content** → no provision is added or edited. The notice quotes no law text, only article
  labels (`sourceLabel`) and dates from the knowledge base; wording is checked with `findBannedWording`
  (C5). "Not legal advice" stays on the page.
- **UX** → `/account` list: three states (affected, same, untracked), keyboard order (notice before
  actions), notice is text, not colour only, `role="status"` not used for static text.

## Verification (specify-first)

- **Red oracles:** the tests named in C1–C7, written first and committed; each command and its
  red output is in Evidence E3 before any implementation. E2E seeding: sign in through the real
  link, save through the UI, then call `/api/account/test-seed?id=...&version=2026.09` (test mode
  only) which rewrites that row's snapshot to an older fingerprint; a second customer is made the
  same way.
- **Commands:** `pnpm verify`; `pnpm exec playwright test e2e/account-track.spec.ts`;
  `pnpm exec stryker run --mutate "packages/engine/src/changes.ts"`.

## Evidence

E1, counts (scratch probe `scripts/_probe48.ts`, deleted after; run with
`pnpm exec tsx scripts/_probe48.ts`):

```
{"version":"2026.11","rules":43,"provisions":93,"missingFromRules":[],"resultRows":43,
 "citedDistinct":78,"missingCited":[],"ruleIdsUnique":43}
```

E1b, across all 11 scenarios (`pnpm exec tsx` scratch probe, deleted): `{"h1Distinct":78,"allScenariosDistinct":79,"scenarios":11,"notInKb":[],"ruleProvisionsNotInKb":0}`.
78 is scenario H1 alone; 79 is the union. `missingFromRules` / `missingCited` above mean "cited but absent from the knowledge base", both empty.

```
```

E2, the compare idea driven on the real engine (scenario H1, 42 counted rules; the snapshot is 6,956
bytes as plain JSON; the date of `AIA-Art6-2` was changed in a copy of the knowledge base):

```
{"changedProvision":"AIA-Art6-2","rulesCountedInH1":42,
 "affectedByThatChange":["25-1","6-2","Art9","Art10","Art11","Art12","Art13","Art14","Art15","Art16",
 "Art17","25-4","Art18","Art20","Art43","Art72","Art73","49-1","Art26","Art86","Art27","49-3"],
 "affectedWhenNothingChanged":0,
 "verdicts":{"does-not-apply":38,"applies":4}}
```

Reading: one changed provision touches 22 rules, so the screen groups by article ("Article 6(2): date
moved, 22 rules") and lists rules only when a verdict flips. A neighbour with nothing changed flags 0.

E3, red run before any implementation (command:
`pnpm exec vitest run packages/engine/src/changes.test.ts apps/web/src/server/tracking.test.ts apps/web/src/server/saved-report.test.ts packages/db/src/customers.test.ts`;
the engine file is a throwing stub, `packages/engine/src/changes.ts`, replaced by the real module):

```
 × records a snapshot of every counted rule        (saved-report.test.ts: Error: not built yet (T-051))
 × keeps the snapshot and replaces it when the same check is saved again
                                                     (customers.test.ts: expected undefined to be '{"version":"2026.09"}')
 FAIL packages/engine/src/changes.test.ts           Error: not built yet (T-051)
 FAIL apps/web/src/server/tracking.test.ts          Error: Cannot find module './tracking'
 Test Files  4 failed (4) | Tests  2 failed | 8 passed (10)
```

`e2e/account-track.spec.ts` is written but not run red: it needs `pnpm build` and the notice and the
seeding route do not exist, so it cannot pass. It is run green at Phase 8. The pre-commit hook runs
`pnpm verify`, so red tests cannot be committed; they stay in the working tree until the build turns
them green, and are committed with it.

E4, green after the build (`pnpm verify`, exit 0): `Test Files 66 passed (66) | Tests 717 passed (717)`, typecheck,
prettier, eslint and dependency-cruiser clean. Engine oracle:
`pnpm exec vitest run packages/engine/src/changes.test.ts` → `Tests 16 passed (16)`.

E5, runtime: `pnpm exec playwright test e2e/account-track.spec.ts` → `2 passed (1.4m)` (the first spec
checks no notice, then the seeded 2026.09 notice, then Check again + Save clears it; the second, a
second customer sees none and the seeding route answers 401 to a stranger). Local preview of an
invented saved report (2026.09, 2 stale articles, one flipped verdict) at `/account` shows: "High-risk
system: Doesn't apply → Applies. Check again for the reason and source.", "Article 2: our text of it
changed. It bears on whether the Act covers the tool at all.", "Article 3(1): … 2 rules rest on it.", the
lawyer line and "Not legal advice."

E6, notes: the build also made `scripts/verify-hooks-live` pass only after this worktree's
`core.hooksPath` was set to its own `scripts/hooks` (it pointed at the main checkout).

## Phase 6 reviews on eb47d70

- security-reviewer: APPROVE (test-seed 404 before session and body; snapshot parse hardened; React text only).
- a11y-reviewer: APPROVE; polish taken: the notice region is named by its report (`aria-labelledby`).
- design-reviewer: APPROVE.
- legal-claims-reviewer: 3 load-bearing taken: binding/guidance label now shows (default lookup, test
  without one); lawyer line from the flow's own review context (`reviewLevelOf`, held equal to the
  report's view by a test, 22 cases); "nothing changed" now says what is compared ("none of the rules,
  dates or articles it rests on has changed"); polish: "a compliance expert" for that level.
- patterns-auditor: gaps taken: ADR-007 written; the test-seed 404 direction is tested
  (`route.test.ts`); the `rule_snapshot` column has a schema test; the plan text matches the code.
- correctness-reviewer: 5 findings; 1–3 are the legal ones above (fixed), 4 fixed (a pending link without a
  snapshot no longer leaves an old snapshot beside new answers: `customers.ts` upsert writes `""`; test
  "drops the old snapshot when the same check is saved again without one"), 5 fixed (route test).

E8, runtime after the review fixes: `pnpm exec playwright test e2e/account-track.spec.ts --repeat-each 2` →
`4 passed (2.2m)`; `e2e/account.spec.ts` (T-046) passes alone. Honest note: one combined run of
account.spec.ts + account-track.spec.ts on one server showed a single failure of the track spec at
the "Save this report" step (the report page had not shown its save offer within 30 s); it did not
repeat in four further runs, and one earlier T-046 failure ("the PDF asks for an email") traced to a
blank `DATABASE_URL` in the harness env, which is now not set. Cause of the single failure not found.

E7, test strength (`pnpm exec stryker run --mutate "packages/engine/src/changes.ts" --concurrency 4`):
first run 76.57 %; after adding the parseSnapshot refusal table and the cites/binding/rule-list
tests: `changes.ts | 92.89 | 221 killed | 1 timeout | 17 survived`. The survivors are equivalent or
cosmetic (hash internals, `toEqual` ignoring undefined fields, a `catch` that returns the same
value): none changes a result the customer sees.

## Review findings taken (legal-claims-reviewer, 2026-12-25)

Headline says "our legal content", not "the law" (our own fixes move content inside a version); a
report that cannot be compared is never "unchanged"; the rule's own `appliesFrom` is in the snapshot;
C5 loops every change kind; a flipped verdict points to Check again for reason and source, with a
lawyer line when the review level is not automatic.

## Adversary findings and repairs (ticket-adversary: BREAKS (plan), 2026-12-25)

The design (snapshot + compare) held; seven plan details broke and are repaired here, not by a new
approach. Probes kept at `scratchpad/probes51/` of the adversary's session.

1. C6 clicked "Save to my account" while signed in; the button reads "Save this report"
   (`SaveReport.tsx:215`). Spec fixed.
2. `restore()` costs ~243 ms per report (50 reports = 12 s; C5 timed out). Repair: `trackingOf` does
   not call `restore`; it reads `answers` from the saved JSON, checks every answer against `FULL_FACTS`
   (fact id and option value exist), and calls `evaluateFullRules` (1 ms). "Check again" still uses the
   full reopen path in the browser.
3. A renamed question or option made every rule flip. Repair: an answer the engine no longer knows
   gives status `untracked` with "We cannot compare this report with today's questions. Check again."
4. A rule that starts citing a new article showed nothing. Repair: compare each rule's citation list;
   a difference is a `source` change of kind "cites".
5. A change to Article 2 (cited only by the excluded `2-scope` row) showed nothing. Repair: the
   snapshot's `sources` include what `2-scope` cites; a source change lists `"2-scope"` among its
   `ruleIds`; the rule list still leaves `2-scope` out.
6. Gone rules and articles had no name. Repair: the snapshot stores each source's `title` and each
   rule's `name`; the notice uses `sourceLabel(title)`.
7. A source with both wording and date changed lost one. Repair: `SourceChange.kinds` is a list.

C3's oracle now takes its provision set from the engine run, not from the snapshot, so a missing
source is a failure (a rename or an omitted citer cannot pass silently). Snapshot size measured by the
adversary: 9,460 bytes for H1 with this shape (E2's 6,956 was without fingerprints per source).

## Decisions

- **Choice A. How a report records its version.** Chosen: keep `knowledge_version` (the cue shown to the
  customer) and add `rule_snapshot` (the evidence). Rejected: version string alone (every bump flags
  every report, and says nothing about why); storing full provision text per report (a copy of the law
  in every row, ~100 KB); keeping every old knowledge base in the engine (a second source of truth, and
  the engine ships one).
- **Choice B. "Affected".** Chosen: a report is affected when re-running its saved answers on the current
  engine gives a different verdict for a counted rule, or a provision the saved result cited has a
  different fingerprint (wording, date or binding), or a rule appeared or disappeared. A version bump
  alone does not flag a report. The rule set is read from the engine (C2, C3), not listed by hand.
  Rejected: comparing only counts (a flip in one direction and one in the other cancel out).
- **Choice C. Words.** Verdicts as `VERDICT_WORD`; articles by `sourceLabel`; dates as "2 December 2027";
  never "compliant", "approved", "certified", never a score.
- **Choice D. Email.** Out of this ticket. Reason: a notice mail needs a trigger (the knowledge base changes
  with a deploy, there is no event to hang it on), consent wording the lawyer must see, its own send
  limits and a real Brevo key; Brevo is not configured and mail stays in `test` mode. Left: see Left.
- **Re-run.** "Check again" reuses the existing Open behaviour and the existing save upsert, so no new
  route is added.

## Left

- Email notice of a change (choice D): needs a deploy-time trigger, consent text, limits and a Brevo key.
- Reports saved before this ticket have no snapshot and can only say "check again".
- Migration 0005 on Neon: owner runs it on deploy.

## Outcome

Before: a saved report said which legal-content version it was made with and nothing more; a customer never learned the content had moved. After: `/account` names, per saved report, the rules whose answer changed, the articles whose wording or date changed and how many rules rest on them, says when a report cannot be compared, and "Check again" clears it. Evidence E1–E7. Not done: email notice (choice D); Neon migration 0005 for the owner on deploy; rebase after PR 47 merges.
