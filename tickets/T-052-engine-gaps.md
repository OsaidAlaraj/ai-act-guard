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
- **C8** — No banned wording in the text a reader meets: every verdict reason and vendor question across all
  scenarios, every single-answer change and 40 random sets; every report block (next steps, small print with Arts 85
  and 87, penalties, the lot) for the same sets; every task in `tasksFor` for every rule in `FULL_RULES` and every
  role; every answer headline and rule title in the web app. Articles 47/48 are the "written declaration the Act
  requires" and "the marking the Act requires" · oracle: `gaps.test.ts` and `apps/web/src/lib/copy.test.ts`.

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
  2026.12. **Why it works:** law text is data copied by script, never retyped. · `novel — driven via scripts/check-knowledge-copy.ts: 311 paragraphs, 0 differences`.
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
  `OTHER_LABEL` in report.ts; `RULE_TITLES`; `SIDE`) fails typecheck if missed. `outcomeKey` keeps its signature (cached inside). `rankedQuestions` and `tasksFor` are newly exported; `RankedQuestion` is a type used only inside the engine.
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
H3       28              28                  713                    730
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
scenarios 15; questions ranked 304 catalogue 305; settle-cost ranked 7842 catalogue 7937
```

Baseline on `origin/main` (11 scenarios, before this ticket): 209 questions, mean 19.00. The same
11 scenarios now: 219 (three new facts, one asked of every provider/importer path). So the ranking
saves one question (H10: once another Annex III area is named the hiring question is moot) and
brings rules to a verdict about 1.2% earlier (settle-cost 7842 against 7937); it does not cut the total, because the total is the
number of questions that matter, which only the answers change. Said plainly: the gain is small.

```
$ pnpm exec tsx <runtime audit over scenarios + 400 random sets>   (before / after)
KB ids 93 / 132 (unique 93 / 132); never cited at runtime: 8 / 3 over the scenarios and 400 random sets (AIA-AnnexIII-3, -6, -7 are reached only by single-answer variations); 8 / 0 over the coverage test's sweep (scenarios, every single-answer change, 200 random sets)
$ grep -rn "AIA-Art85" packages apps    (before)  → only its definition (aia-2026-11-coverage.ts:90)
```

```
$ pnpm exec tsx scripts/check-knowledge-copy.ts      (network: one read-only GET of the Publications Office copy)
entries 39, paragraphs 311, differences 0
control (must be false): false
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

- **Review round 1 (legal-claims-reviewer, correctness-reviewer), all taken:** Art 60 text now keeps the
  secure-section / Art 49(5) registration, the "no tacit approval means authorisation" condition and the
  legal representative (Art 60(4)(b)-(d)); Art 54 stays "can't tell yet" for an open-source model
  because the Art 54(6) exemption needs public weights, architecture and usage information; "branch" dropped from the
  "established" help (no source for it); role "both" is not its own importer or distributor (Art 3(7));
  a Section B product leaves the new duties before the fact questions are asked; SECTION_B now names Art 60a
  (Art 2(2)); Art 24 adds the quality-management check (Art 16(c)) and "tell the provider or importer";
  the C3 task oracle can now fail; measure-questions.ts answers an unscripted catalogue-order question "no".
- **Review round 2 (ticket-adversary):** the proof was weaker than the product. Added oracles that fail when the thing
  they guard breaks (each checked by a negative control): a reversed ranking now fails `ranking.test.ts`; changed law
  wording in copied entries fails the quote checks in `gaps.test.ts`; the small print must itself source Art 85;
  the next-step check can fail; the audit line above now states its method. Not covered by it: the Art 22 entry
  lives in the older `aia-2026-11.ts`, which was already verified verbatim at the start.
- **Left for the lawyer pack (decided by default, not by us):** Art 22 sits in the EUR 15m fine tier in
  report.ts; Art 99(4)(b) names "obligations of authorised representatives" but Art 16 does not list Art 22,
  so the provider's failure to appoint may fall under Art 99(1). Art 54 cites Art 111(3) but does not yet state
  its 2 August 2027 date for models marketed before 2 August 2025. A deployer that imports and puts its own
  name on the tool gets both Art 25(1) and Art 23 (Art 25(1)(a) makes it a provider): left as is, flagged.

- **Review round 3 (patterns audit, 9 items, each re-derived before changing):**
  1. next-step test now loops `FULL_RULES` × roles through `tasksFor` (exported), no typed list, no exclusions;
  2. banned-wording sweep widened as C8 says;
  3. Art 24 now has a vendor question (asked of a deployer-side distributor, tested). Art 54 and Art 60 are duties of the
     provider only: a deployer gets "does not apply", so they carry no vendor question by design. Role, date and a binding
     source are asserted for every new rule that applies; the report's "what would change this" section is asserted to
     name each new rule;
  4. Blast-radius line corrected; Art 54's text now states 2 August 2027 for models placed on the market before
     2 August 2025 (Art 111(3), in the knowledge base);
  5. **Names: kept**, with a comment. `grep -rn PROVISIONS_2026_11` shows 16 importing files in engine, web and scripts plus
     other branches (T-051, T-053); a rename would touch all of them for no reader benefit. The header of
     `aia-2026-11.ts` and the `ports.ts` example now say 2026.12, and the constant carries a comment on why its name stays;
  6. `EXCLUDED`, `citedIds`, `uncited` are no longer exported; `RankedQuestion` is no longer re-exported;
  7. Three coverage checks: the older `full/law-gaps.test.ts` "every rule cites provisions that exist" and the
     "every source resolves" loop in `full/coverage.test.ts` were deleted. Survivors cover both directions:
     `gaps.test.ts` (every `FULL_RULES` provision id exists, has a source URL and a binding flag) and
     `knowledge/coverage.test.ts` (every id cited at runtime or in a report exists; every KB id is cited);
  8. `clearRankingCaches()` plus a test that runs every scenario warm, then cold in reverse order, and compares questions
     and verdicts. Cost: a full run of one scenario was about 70 ms before and is about 250 ms cold after this ticket
     (adversary measured mean 6.9 to 22.5 ms per question step, worst 33 to 225 ms; adr-001 limit 4 s). The three
     slow tests carry explicit timeouts;
  9. `scripts/check-knowledge-copy.ts` fetches the official consolidated text and checks every paragraph of all 39 copied
     entries (see Evidence).

## Outcome

Filled at close.

## E2E order fix (found by the T-053 session)

`e2e/flow.spec.ts` "entry to result" failed for H7, H1, H2, H10, H11 on this branch (5 failed, 19 passed:
`pnpm exec playwright test e2e/flow.spec.ts --timeout 240000`). Cause: the page answers the five
banned-use questions on one screen, and the helper listed them in catalogue order, while the ranked engine
now asks `p5Biometric` first. A probe of `runFull(H7).questionsAsked` (p5 ids only) printed
`p5Manipulation,p5Scoring,p5Biometric,p5Emotion,p5Sexual` on the main checkout (c806fd3) and
`p5Biometric,p5Manipulation,p5Scoring,p5Sexual,p5Emotion` here. The page and the engine are the same
producer (`nextFullStep`); only the test's expectation drifted. Fix: `byScreen()` in `e2e/answering.ts`
groups consecutive questions by the web app's own `screenOf`, and the comparison is per screen; a new
test per scenario in `FULL_SCENARIOS` (derived) drives the page and compares its screen order with
`questionsAsked`. A swapped order of two non-screen questions still fails (probe: `false`).
After: `pnpm exec playwright test --timeout 240000` → 65 passed. Evidence: novel — driven via the commands above.
