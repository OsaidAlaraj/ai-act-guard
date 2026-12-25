# T-053: Fix guidance for every to-do: steps, indicative size, templates and a vendor checklist

**Type:** Component · **Phase:** Stage B · **Depends on:** T-052 (base branch `claude/engine-gaps-d2f836`, not merged; 132 provisions, rules Art 22, 23, 24, 54, 60) · **ADR:** creates adr-007 (checklist store port), cites adr-001, adr-002, adr-003

| Started    | Completed |
| ---------- | --------- |
| 2026-12-25 | open: see Outcome |

## Goal

Today the report's to-do list says _what_ ("Write the technical documentation.", who, a rough
effort word) and stops. A small firm cannot act on that. After this ticket every to-do carries
numbered steps, what to prepare, who in the company owns it, what to ask the tool's vendor, the
provision it comes from, an **indicative size** (small, medium or large, labelled "indicative
estimate"), and, where a text makes sense, a **copyable, fillable template** (the AI notice,
an AI literacy training plan, a human oversight procedure, an incident log entry, a vendor
email, and the rest of the derived set). A business that deploys someone else's tool also gets a
**vendor checklist**: per rule, items it answers Full / Partial / None about its vendor, kept
in the browser session for now behind a small port so signed-in accounts can plug in later.
All text is written from the knowledge base and fixed templates in the engine; no model writes or
rewords any of it (the only existing model "polish" is the expert's own note, `polish-text.ts`,
which is not in this path). The screen and the PDF both show it, from the same `buildReport` output
(D5 items 8 and 9).

## Acceptance criteria

- **C1** — Every rule in `FULL_RULES` has a guidance entry (steps, what to prepare, owner, what to ask
  the vendor, size); a rule added or renamed in the producer without one fails the test, and a
  guidance key that is not a rule fails it too · oracle: `packages/engine/src/guidance.test.ts`
  "covers exactly the rules the engine has".
- **C2** — Every guidance line (each step, each prepare item, each vendor ask) carries a
  knowledge-base provision id that resolves in `PROVISIONS_2026_11` · oracle: `guidance.test.ts`
  "every line cites a provision that resolves".
- **C3** — No banned wording in any guidance, template, checklist or new report text, over every rule,
  every scenario and the single-answer variations; Art 47/48 read "the written declaration the Act
  requires" and "the marking the Act requires"; verdicts only Applies / Doesn't apply / Can't tell
  yet · oracle: `guidance.test.ts` banned-wording loop, `report.test.ts` loop over `FULL_SCENARIOS`.
- **C4** — Size is `small | medium | large`, derived from the effort word the next step already prints
  (`under an hour`, `a day`, `a few days` → small; `days`, `weeks` → medium; `months` → large), always
  printed as "Small (indicative estimate)" and so on; no hours, money, percentage or score appears in
  any guidance, template or checklist text · oracle: `guidance.test.ts` "size follows the effort word,
  for every rule" and "no hours, money or scores".
- **C5** — The template set is derived from `FULL_RULES`: each rule maps to templates or to a reasoned
  exclusion; an exclusion that names no rule fails; every template has fillable `[placeholders]`, fills
  `[Company]` and `[Tool]` when known, cites a resolving provision, and carries "draft, not legal advice"
  · oracle: `packages/engine/src/templates.test.ts`.
- **C6** — The vendor checklist is derived the same way (rule → items, or reasoned exclusion); each
  item is answered `full | partial | none` by the customer; no score, total or percentage is produced
  anywhere (the module exports no function that combines answers) · oracle:
  `packages/engine/src/vendor-checklist.test.ts`.
- **C7** — `ChecklistStorePort` (`ports.ts`) with an in-memory adapter (engine) and a browser-session
  adapter (`apps/web/src/lib/checklist-store.ts`); answers survive a reload within the session; invalid
  stored values are dropped · oracle: `vendor-checklist.test.ts` "port contract", `apps/web/src/lib/checklist-store.test.ts`.
- **C8** — `buildReport` adds sections `guidance`, `templates`, `checklist`; screen and PDF render the
  same blocks; the PDF shows the customer's checklist answers when `/api/report` is given them (the body's
  `checklist` object, invalid entries dropped, body still capped at 40,000 bytes) · oracle: `report.test.ts`,
  `apps/web/src/server/report-pdf.test.ts` (extended), `apps/web/src/app/api/report/route.test.ts` (new).
- **C9** — The to-do card on the report screen opens a native `<details>` "How to do this" with steps,
  what to prepare, owner, vendor asks, size and templates (copy buttons that announce "Copied"), and
  renders an empty `<div data-slot="get-help">` for T-047 (nothing visible now); a "Vendor checklist" tab
  has a `fieldset` of three radios per item; WCAG 2.2 AA · oracle: `ReportScreen.test.tsx` (extended) and
  `e2e/result.spec.ts` axe step on the report with the disclosure and the checklist open (extended).
- **C10** — No model in the path: the three new modules import no gateway, model port or framework;
  same input gives the same output · oracle: `pnpm arch` (depcruise, part of `pnpm verify`) and
  `guidance.test.ts` "is deterministic" (called twice, deep-equal; source file has no `ModelPort` import).

**Done when:** every oracle is green with its command + output in Evidence; `pnpm verify` is green;
the runtime run is green if a behaviour path changed; every reviewer seat's verdict is recorded
(adr-003).

## Research

- Product truth: D5 items 8 and 9 (`.code-foundations/research/2026-11-14-ai-act-guard.md`): next steps
  name who, what artifact, by when, rough effort; vendor questions are copyable text the app never sends.
- Gap analysis rows 1, 2, 7 (`docs/research/launch-gap-analysis.md`, owner's checkout): vendor checklist
  per item answered Full / Partial / None, no score; one template per to-do, derived from the to-do
  list so none ships without one. Competitor tools were read as marketing pages only.
- Legal content: only the 132 knowledge-base ids (T-052). Guidance cites a provision by id and
  restates what its text requires; where the text does not say how, the step is "ask a lawyer" (see Decisions).
- Existing shapes: `report.ts` `TASKS` (who, task, effort per `FullRuleId`), `tasksOf` in
  `apps/web/src/components/report/model.ts` reads the "next" section, `ReportBlock.tsx` and
  `report-pdf.ts` render blocks, `Todo` in `ReportScreen.tsx` renders cards.

## Technical Plan

Names (so nothing is invented during the build):

- `guidance.ts`: `type Size = "small"|"medium"|"large"`, `SIZE_LABEL`, `type GuidanceLine = readonly [text, provisionId]`,
  `interface GuidanceEntry {steps, prepare, askVendor: readonly GuidanceLine[]}`, `GUIDANCE: Record<FullRuleId, GuidanceEntry>`,
  `sizeOfEffort(effort): Size`, `guidanceFor(ruleId, role): Guidance` (adds `owner`, `effort`, `size`, `sizeLabel`), keyed by `GuideKey` =
  rule id | `lawyer-2027` | `vendor-notice` (the two steps the report adds that belong to no one rule). Owner and
  effort come from `tasksFor` (one measurement); it now lives in `tasks.ts` (moved out of `report.ts` to avoid an
  import cycle) and is re-exported. Size is derived from the effort word, not stored in the table.
- `templates.ts`: `TemplateId` = 18 ids: `ai-notice | emotion-notice | content-label | literacy-plan |
  oversight-procedure | log-policy | incident-log | workers-notice | explanation-reply | risk-file | data-record |
  tech-doc-outline | instructions-for-use | qms-outline | rights-assessment | vendor-request | monitoring-plan |
  representative-mandate`; `TEMPLATES`, `RULE_TEMPLATES:
  Record<FullRuleId, {use: readonly TemplateId[]} | {none: string}>`, `fillTemplate(id, {company, tool})`.
- `vendor-checklist.ts`: `CHECKLIST_ANSWERS = ["full","partial","none"]`, `CHECKLIST: Record<FullRuleId,
  {items: readonly GuidanceLine[]} | {none: string}>`, item id = `<ruleId>:<n>` (1-based), `checklistItems(ruleId)`,
  `parseChecklistAnswers(unknown)` (keeps known ids with a known answer, drops the rest),
  `createInMemoryChecklistStore()`. Exports nothing that adds answers up.
- `ports.ts`: `ChecklistAnswerMap = Readonly<Record<string, "full"|"partial"|"none">>`; `interface ChecklistStorePort
  { load(reportKey: string): Promise<ChecklistAnswerMap>; save(reportKey: string, answers: ChecklistAnswerMap): Promise<void> }`.
- `report.ts`: `Block` gains `guide {ruleId, title, task, owner, sizeLabel, steps, prepare, askVendor: {text, source}[],
  templates: {id, title}[]}`, `template {id, title, text, source}` and `checklist {ruleId, title, items: {id, text, source,
  answer?}[]}`; `item` gains optional `ruleId`; `REPORT_SECTIONS` gains `guidance` ("How to do each step"), `templates`
  ("Templates"), `checklist` ("Vendor checklist") after `next`; `ReportInput` gains optional `checklist: ChecklistAnswerMap`.
- Web: sessionStorage key `aag-checklist:<checkId()>`; `data-slot="get-help"`; POST body `{...flow, checklist}`.

Changes, each with its tag:

- `guidance.ts` (engine). **Why it works:** an exhaustive record typed by rule id, so tsc fails on a missing rule, plus a test
  that derives the rule list from `FULL_RULES`. · `proven — matches packages/engine/src/report.ts:78 (TASKS) and :361 (FINE_TIER)`.
- `templates.ts`, `vendor-checklist.ts` (engine). **Why:** same pattern, with `{none: reason}` as the only way out. ·
  `proven — matches packages/engine/src/report.ts:361 (FINE_TIER) and knowledge/coverage.test.ts reasoned exclusion list`.
- `ChecklistStorePort` in `ports.ts` + `adr-007`. **Why:** the engine names what it needs, adapters (browser now, account later)
  implement it. · `proven — matches packages/engine/src/ports.ts:54 (LegalKnowledgePort)` (port in the same file, adapters outside).
- `report.ts` blocks and sections. **Why:** one structure for screen and PDF (D5). · `proven — matches report.ts copy block
  (Block union, report.ts:28 to 37 on the base) rendered by apps/web/src/components/ReportBlock.tsx:136 (Letter)`.
- `ReportScreen.tsx` Todo card details and checklist tab. **Why:** native `<details>`, `fieldset`/radio, no new tokens. ·
  `proven — matches ReportScreen.tsx:89 (Todo) and Keel Button/ShellTabs components`.
- `lib/checklist-store.ts` (web adapter). · `novel — driven via checklist-store.test.ts (jsdom sessionStorage) and a Playwright
  reload step in e2e/result.spec.ts`.
- `/api/report` reads `checklist`. **Why:** the verdicts are already recomputed server-side from answers (route.ts), so answers
  to the checklist follow the same rule: untrusted, parsed to a closed set. · `proven — matches apps/web/src/app/api/report/route.ts:18`.
- PDF sections. · `proven — matches apps/web/src/server/report-pdf.ts detail() at "const detail"`.

## Blast radius

- **Signature change** → `Block` union and `REPORT_SECTIONS` widened: every exhaustive use of `block.type` and every count of
  sections. Enumerated at build time with `grep -rn "REPORT_SECTIONS\|block.type\|b.type" apps packages e2e scripts` and pasted
  in Evidence. `tasksFor` newly exported (no other signature changes).
- **Port change** → new `ChecklistStorePort` only: adapters = the in-memory one and the web one; no existing port changes.
- **Architecture** → engine stays pure TypeScript; `pnpm arch` runs in `pnpm verify`.
- **Irreversible sink** → none: no model call, no database write, no network. Checklist answers stay in the browser session
  until the user downloads the PDF, then go once in the POST body. The Neon-backed account storage (PR 47) is NOT staged here.
- **Untrusted input** → customer checklist answers reach the PDF route: parsed by `parseChecklistAnswers` to known item ids and
  three answers, anything else dropped (not rejected); body still capped at 40,000 bytes by `readLimited`; rendered as text.
  Company and tool names reach templates: plain text in a `<pre>`, never HTML.
- **Legal content** → every guidance line cites a knowledge-base id (C2); banned-wording loop (C3); Art 47/48 phrasing;
  `Art43` avoids the banned term ("assessment procedure"). Templates are drafts, marked as such.
- **UX** → Decision Path §3 (report) and §5 (states): to-do card gains a disclosure; the report gains one tab ("Vendor
  checklist", only when the role is not provider and a rule applies); full-report sections +3; PDF pages +. Keyboard: native
  `<details>`/`<summary>`, radios with arrow keys; screen reader: "Copied" in a polite live region.

## Verification (specify-first)

- **Red oracles, one per criterion:** see Evidence "red": each test file below fails on the base tree because the modules
  do not exist (import error) or the sections are missing.
  `guidance.test.ts` (C1 to C4, C10), `templates.test.ts` (C5), `vendor-checklist.test.ts` (C6, C7),
  `report.test.ts` (C3, C8), `checklist-store.test.ts` (C7), `route.test.ts` and `report-pdf.test.ts` (C8),
  `ReportScreen.test.tsx` and `e2e/result.spec.ts` (C9).
- **Commands:** `pnpm verify`; `pnpm exec vitest run packages/engine apps/web`;
  `pnpm exec stryker run --mutate "packages/engine/src/guidance.ts,packages/engine/src/templates.ts,packages/engine/src/vendor-checklist.ts"`;
  `pnpm e2e` for the runtime run.

## Evidence

```
$ pnpm exec vitest run packages/engine/src/guidance.test.ts packages/engine/src/templates.test.ts packages/engine/src/vendor-checklist.test.ts packages/engine/src/report-guidance.test.ts apps/web/src/lib/checklist-store.test.ts apps/web/src/app/api/report/route.test.ts
 FAIL  packages/engine/src/guidance.test.ts          Error: Cannot find module './guidance'
 FAIL  packages/engine/src/templates.test.ts         Error: Cannot find module './templates'
 FAIL  packages/engine/src/vendor-checklist.test.ts  Error: Cannot find module './vendor-checklist'
 FAIL  packages/engine/src/report-guidance.test.ts   Error: Cannot find module './templates'
 FAIL  apps/web/src/lib/checklist-store.test.ts      Error: Cannot find module './checklist-store'
 FAIL  apps/web/src/app/api/report/route.test.ts  > prints guidance, templates and the vendor checklist in the PDF
   AssertionError: expected 'Keel\nE U A I A C T R E P O R T\nCV S…' to contain 'How to do each step'
 FAIL  apps/web/src/app/api/report/route.test.ts  > shows the customer's answer next to the item, and ignores anything it does not know
   AssertionError: expected 'Keel…' not to be 'Keel…'   (the PDF is identical with and without answers)
 Test Files  6 failed (6)   Tests  2 failed | 1 passed (3)
```

Red for C1 to C8 (C10's source check is in `guidance.test.ts`, also red). C9 (`ReportScreen.test.tsx`, `e2e/result.spec.ts`) is added with the UI step and recorded below when it is red.

Finding while driving the real engine (`scripts/_t/vq.ts` run over the 15 scenarios): for a deployer the provider duties (Art 9 to 18, 20, 43, 72, 73, 49-1, 22, 23, 50-1, 25-4)
come back `does-not-apply` **with a `vendorQuestion`**, so "the vendor checklist" is keyed on a rule having a vendor question (or being a deployer duty that applies), not on the verdict
"applies". The ticket's first reading (checklist for rules that apply) would have shown a deployer an empty checklist.

## Decisions

Defaults chosen, **open, owner to confirm** (the owner said not to stop):

- **Size mapping.** Derived from the effort word the report already prints: `under an hour`, `a day`, `a few days` → Small;
  `days`, `weeks` → Medium; `months` → Large. Printed "Small (indicative estimate)". No hours or money anywhere.
- **Checklist audience.** A rule is listed when it has a vendor question, or when the role is deployer and the rule applies; never
  for a provider ("both" only through a vendor question). A provider's equivalent is its own suppliers (Art 25(4)), which has its
  own guidance line. The vendor checklist tab appears only when at least one rule is listed.
- **Architecture addition.** New depcruise rule `fixed-guidance-text`: `guidance`, `templates`, `vendor-checklist` may not import
  `reading`, `extraction`, `runner`, `pages`, `steering` or `test-case` (the model-facing modules). The engine tsconfig has
  `types: []`, so a source-text test was not possible; the rule is the oracle.
- **Art 73 deadlines.** The KB has no Art 3(49) (serious incident), so the incident steps say "ask a lawyer which time limit
  applies" and name no number of days. Open, owner to confirm.
- **Legal review of drafts.** Templates carry "Draft, not legal advice. Filling this in does not show that a duty is met. No lawyer
  has reviewed it." Text a firm will publish (AI notice, emotion notice, content label) sits between "--- Text to publish ---" markers.
- **Checklist storage.** Browser session first (`sessionStorage`) behind `ChecklistStorePort`; accounts (PR 47) later implement it.
  A saved report in an account then keys answers by report id; until then the key is the check id of this tab.
- **Templates are drafts.** Each says "Draft, not legal advice" and what to fill in; they restate what the provision requires and do
  not claim to satisfy it. Lawyer review before release is the owner's call.
- **Where the Act does not say how**, the step says "ask a lawyer" or points to the provision; nothing invents a method.
- **"Get help" slot.** An empty `<div data-slot="get-help">` inside each to-do card, after the details; renders nothing now.
- **Approaches weighed:** (A) typed `Block` variants and new report sections, chosen: one structure for screen and PDF. (B) free text
  lines in `item` blocks: no structure for the card or for answers. (C) a separate guidance API: a second producer that can drift
  from the report.
- **No AskUserQuestion:** the owner prescribed the approach and said not to stop.

- **PDF time (open, owner to decide).** The new sections took H1 from 7 to 17 pages (0.5–0.8 s to 1.7–2.5 s alone) and H3
  from 12 to 27 pages (1.0–1.4 s to 3.7 s). adr-001 says 5 s; it is not edited here. `report-pdf.test.ts` keeps an 8 s ceiling for
  parallel-run noise and names the reason. Options for the owner: accept 5 s as met alone, raise the ADR, or trim the PDF.

## Evidence (green, 2026-12-25)

```
$ pnpm exec vitest run                      (the pre-commit gate, `pnpm verify`, ran green with the worktree's own hooks path)
 Test Files  69 passed (69)   Tests  828 passed (828)
$ pnpm exec stryker run --mutate "packages/engine/src/guidance.ts,packages/engine/src/templates.ts,packages/engine/src/vendor-checklist.ts"
 All files 93.98 % (121 killed, 4 timeout, 8 survived)  guidance 91.43  templates 93.02  vendor-checklist 96.36   (measured before the review fixes)
$ pnpm exec playwright test --timeout 240000       (whole suite, free port 3100)
 46 passed, 5 failed: flow.spec.ts "entry to result" H7, H1, H2, H10, H11
```

The 5 e2e failures are the order of questions: the page asks `p5Manipulation, p5Scoring, p5Biometric, p5Emotion, p5Sexual`, the test's
`runFull(...).questionsAsked` says `p5Biometric … p5Sexual`. This is the base branch's ranked question order (T-052, `clearRankingCaches`),
which T-053 does not touch; not investigated further, **open for the T-052 owner**. The new T-053 e2e step passed in this run.

Counts and commands: `git diff --stat claude/engine-gaps-d2f836..HEAD`, tests per `pnpm exec vitest run packages/engine apps/web`.

## Reviewer verdicts

| Seat | Verdict |
| ---- | ------- |
| ticket-planner, ticket-adversary, fact-checker, legal (ticket) | findings fixed in this ticket (see Decisions and commits) |
| security-reviewer (frozen diff 7a054c) | APPROVE |
| design-reviewer | APPROVE |
| correctness-reviewer | 3 load-bearing: PDF dropped the warning above the guides (fixed), providers offered the vendor request (fixed, `templatesFor`, rule x role test), PDF 5 s limit (open, see Decisions); polish: e2e step timeout (fixed), failed save reverted silently (fixed: the screen now says the answer is unsaved) |
| legal-claims-reviewer | 9 + 1 findings fixed in dd99730; re-review: 2 more (Art 60 tacit approval only where national law allows; Art 26 line cited to Art 73 instead of Art 26) fixed with pinning tests in the final commit; not re-run after that |
| a11y-reviewer | 2 findings fixed in dd99730; re-review: APPROVE (two polish notes left: chevron alt text, role on the pre) |
| patterns-auditor | 1 gap fixed (special guide keys in the derived loops); re-review: role list now from EXPECTED_ROLES and the port's reject-on-failed-save contract written in ports.ts and adr-007 (fixed); a test of the hook's saved/unsaved flip is not written (open, low) |

## Outcome

Built: fixed guidance for every rule and the two extra steps, 18 draft templates (role-aware), a vendor checklist with the customer's
own answers (session storage behind `ChecklistStorePort`, unsaved answers said out loud), guidance/templates/checklist in the screen and PDF.
Not pushed, no PR. **Open for the owner:** size mapping, checklist audience, session-only storage, templates are unreviewed drafts, Art 73
timings (no Art 3(49) in the KB), the PDF time limit (see Decisions), the T-052 e2e question-order failures.

