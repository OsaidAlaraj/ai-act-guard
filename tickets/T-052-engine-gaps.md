# T-052: Engine gaps: the provisions the tool never assessed, a derived coverage test, a smarter question order

**Type:** Component · **Phase:** Stage B · **Depends on:** none (T-051 compares saved reports to the legal content version this ticket bumps) · **ADR:** cites adr-001, adr-002, adr-003

| Started    | Completed |
| ---------- | --------- |
| 2026-12-25 |           |

## Goal

Make the engine's legal coverage complete for launch from public official sources only (no
lawyer this phase). Customers see five new rules (authorised representative of a provider outside
the EU; importer; distributor; the same representative for general-purpose models; testing in
real-world conditions), better sources on existing rules (supply-chain, conformity route, rights
of affected people), and a question order that settles the most open rules first. Nothing in the
UI is redesigned; copy changes go through the existing report renderer.

## Acceptance criteria

- **C1** — Research file lists every operative provision with URL + article, "in KB / cited /
  binds / applies from / binding or guidance / decision" · oracle: `docs/research/engine-gap-research.md`
  (Part 1; reviewed by fact-checker).
- **C2** — Every added provision is in the knowledge base verbatim with source and appliesFrom ·
  oracle: `packages/engine/src/knowledge/knowledge.test.ts` (version, ids, verbatim sample) and
  `packages/engine/src/full/gaps.test.ts` "cites only provisions in the knowledge base".
- **C3** — Rules Art22, Art23, Art24, Art54, Art60 apply and do not apply on the right facts, with
  role, applies-from date, the one fact that flips them, a vendor question for a deployer-side
  business, and a next-step task · oracle: `packages/engine/src/full/gaps.test.ts`.
- **C4** — A completeness test derives its domain from the knowledge base: every provision id is
  cited by a verdict or the report, or is on a reasoned exclusion list (empty today), and it
  fails closed on an added or renamed id · oracle: `packages/engine/src/knowledge/coverage.test.ts`.
- **C5** — Article 85 is cited properly (small print of the report, with Article 87) · oracle:
  `gaps.test.ts` "Article 85 is cited".
- **C6** — The next question is the one settling the most open rules inside the legal test's step
  order; a question that depends on another open one is not pulled ahead of it; the same facts
  give the same questions and verdicts · oracle: `packages/engine/src/full/ranking.test.ts`.
- **C7** — Questions to reach every verdict, and how early each rule is settled, measured before
  and after · oracle: `pnpm exec tsx scripts/measure-questions.ts`.
- **C8** — No banned wording in any new rule text; Articles 47/48 are the "written declaration the
  Act requires" and "the marking the Act requires" · oracle: `gaps.test.ts` banned-wording loop over
  every rule's output across all scenarios, single-answer variations and 120 random sets.

**Done when:** every oracle is green with its command + output in Evidence; `pnpm verify` is green;
every reviewer seat's verdict is recorded (adr-003).

## Research

Official text: Publications Office Cellar, consolidated Reg. (EU) 2024/1689 as of 27 July 2026
(`https://publications.europa.eu/resource/celex/02024R1689-20260727`, anchors `#art_N`, `#anx_N`),
Omnibus Reg. (EU) 2026/1744 (`…/celex/32026R1744`), original text for recitals (`…/celex/32024R1689`).
EUR-Lex itself answers automated clients with an empty challenge page. Full table (92 rows):
`docs/research/engine-gap-research.md`. Existing 93 KB entries were re-checked verbatim against the
consolidated text: all match apart from layout.

## Technical Plan

- **What:** `packages/engine/src/knowledge/aia-2026-11-gaps.ts` (new, 39 entries copied by script
  from the consolidated text) spread into `aia-2026-11.ts`; `LEGAL_CONTENT_VERSION` 2026.11 →
  2026.12. **Why it works:** law text is data copied by script, never retyped. · `novel — driven via
  scripts compared each entry with the consolidated HTML: 0 differences after normalising
  whitespace`.
- **What:** `full/rules.ts`: five new rules, wider `appliesTo` (`importer`, `distributor`), extra
  sources on existing rules (Art 8, 11, 15, 17, 20, 26, 43, 53, 55, 86, 5, 6). Art 54 split out of
  Art 53. **Why:** each added provision is cited by a rule or the report. · `proven — matches
  full/rules.ts dutyRule/duty/gpaiDuty pattern`.
- **What:** `full/facts.ts` three facts (`providerBase`, `supplyRole`, `realWorldTest`), all in
  step "verdict". · `proven — matches full/facts.ts existing facts`.
- **What:** `report.ts` tasks, penalty tier, small-print line for new rules. Web: `RULE_TITLES`,
  `SIDE`, `HEADLINES`, `PROFILE_ROWS` entries only. · `proven — matches the exhaustive
  Record<FullRuleId,…> maps (tsc fails if one is missing)`.
- **What:** `full/assessment.ts` `rankedQuestions`: within the first legal-test step that has an
  open worthwhile question, rank by how many currently open rules some answer settles; a question
  whose worth hangs on another open question stays behind it. Cached rule evaluation. ·
  `novel — driven via scripts/measure-questions.ts (Evidence)`.

## Blast radius

- **Signature change** → `FullRuleId` union widened: every exhaustive map (`TASKS`, `FINE_TIER`,
  `OTHER_LABEL` in report.ts; `RULE_TITLES`; `SIDE`) fails typecheck if missed. `outcomeKey`
  signature narrowed (internal). `rankedQuestions`/`RankedQuestion` newly exported.
- **Architecture** → engine stays pure; `pnpm verify` runs depcruise.
- **Irreversible sink** → none: no model call, no Neon write, no network at runtime. Research used
  read-only fetches of public EU pages.
- **Untrusted input** → none read.
- **Legal content** → 39 provisions added; 5 rules; D13 step order kept (new facts are step
  "verdict"; the order test asserts step order). Banned wording: loop in `gaps.test.ts`.
- **Version bump → T-051**: saved reports carry legal content version 2026.11; the tracker must
  treat 2026.12 as "law content changed" and show the five new rules as additions.
- **UX** → the question order changes for every customer; three new questions appear only to the
  roles they concern.

## Verification (specify-first)

- **Red oracles.** Red-first was done on the instrument, not by committing red code (the pre-commit
  hook runs the gate): before any edit, a runtime audit over every scenario plus 400 random answer
  sets found 8 never-cited ids (`AIA-Art3-4, Art85, Art3-35, Art3-41, Art3-64, Art3-66, Art3-68,
  AnnexI`), the derived coverage test expresses exactly that; the naive ranking was red twice:
  `UnscriptedQuestionError: The engine asked "changedTool"` (scripts/measure-questions.ts) and 310
  questions against 306 for catalogue order. The final ranking turns both green.
- **Commands:** `pnpm verify`; `pnpm exec vitest run packages/engine apps/web`.

## Evidence

```
$ pnpm exec tsx scripts/measure-questions.ts
id    asked(ranked) asked(catalogue) settle-cost(ranked) settle-cost(catalogue)
H1       21              21                  531                    536
H2       23              23                  657                    661
H3       29              29                  744                    762
H4       19              19                  506                    510
H5       25              25                  602                    606
H6       20              20                  552                    557
H7       17              17                  453                    458
H8       21              21                  531                    536
H9        2               2                   96                     96
H10      24              25                  578                    604
H11      19              19                  491                    494
H12      24              24                  579                    583
H13      21              21                  531                    536
H14      21              21                  531                    536
H15      19              19                  491                    494
scenarios 15; questions ranked 305 catalogue 306; settle-cost ranked 7873 catalogue 7969
```

Baseline on `origin/main` (11 scenarios, before this ticket): 209 questions, mean 19.00. The same
11 scenarios now: 220 (three new facts, one asked of every provider/importer path). So the ranking
saves one question (H10: once another Annex III area is named the hiring question is moot) and
brings rules to a verdict about 1.2% earlier; it does not cut the total, because the total is the
number of questions that matter, which only the answers change. Said plainly: the gain is small.

```
$ pnpm exec tsx <runtime audit over scenarios + 400 random sets>   (before / after)
KB ids 93 / 132 (unique 93 / 132); never cited at runtime 8 / 0
$ grep -rn "AIA-Art85" packages apps    (before)  → only its definition (coverage.ts:90)
```

## Decisions

- **Version bump.** The repo rule (`LEGAL_CONTENT_VERSION` in `aia-2026-11.ts`, compared by T-051)
  says content changes bump it: 2026.11 → 2026.12. Owner told in the final report.
- **Art 54 split from Art 53.** Art 53 text mentioned the representative; Art 54 has its own
  exemption (open-source, no systemic risk) and its own fact (`providerBase`), so it is its own rule.
- **Ranking is bounded by the legal test's step order (D13.1)**, so the ranking only reorders
  inside a step; a naive global "settles most" order is wrong because it pulls dependent questions
  (e.g. `changedTool`) ahead of the ones that decide whether they matter.
- **No AskUserQuestion:** the owner prescribed the approach in the task.

## Outcome

Filled at close.
