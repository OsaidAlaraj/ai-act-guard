# T-003: engine hiring scenario and escalation rulebook v1

**Type:** Component · **Phase:** Stage A, plan Phase 4 (lane B) · **Depends on:** T-002 · **ADR:** creates adr-005, adr-006

| Started    | Completed |
| ---------- | --------- |
| 2026-12-14 |           |

## Goal

A firm that builds or uses a hiring tool gets the Art. 5 screen, its role, the Annex III(4) and
Art. 6(3) result, its duties per role with dates, a confidence with a reason on every finding, and a
review level (automatic, compliance expert, lawyer). Chatbot behaviour does not change.

## Acceptance criteria

- **C1** (DW-4.1) every citation resolves in the knowledge base; every step in `LEGAL_TEST_STEPS` is
  assessed on the full track · oracle: `src/full/full.test.ts`
- **C2** (DW-4.2) the hiring scenarios give the expected result per role; edge cases: both roles,
  exemption with profiling, "can't tell" on a high-risk fact · oracle: `src/full/full.test.ts`
- **C3** (DW-4.3) any possibly prohibited or high-risk result escalates to a lawyer, checked over the
  whole rule set · oracle: `src/escalation.test.ts`
- **C4** (DW-4.4) existing tests pass unchanged · oracle: `git diff origin/main -- '*.test.ts'` shows
  only new files, and `pnpm verify`
- **C5** (D2, D5.3, D6, D13.2–4, D14) provider extra questions, confidence with reason, the three
  Commission guidelines, review levels and hand-over, 3-run comparison · oracle: both test files

**Done when:** every oracle is green with its command and output below, and `correctness-reviewer`
and `legal-claims-reviewer` verdicts are recorded (the plan's lighter review replaces the `/work`
pre-review).

## Research

Law text: consolidated Reg. (EU) 2024/1689 of 27 July 2026
(`http://data.europa.eu/eli/reg/2024/1689/2026-07-27`, fetched from
`publications.europa.eu/resource/celex/02024R1689-20260727`), cross-read with Reg. 2026/1744
(`…/celex/32026R1744`). Provision texts are generated from that file, not typed.

Post-Omnibus dates (open item O3), read in Article 113 of both: Annex III high-risk (Chapter III
Sections 1–3) 2 December 2027; Annex I 2 August 2028; new Art. 5(1)(ba)/(bb) 2 December 2026;
Art. 111(4) 2 December 2026.

Guidance: C(2025) 5052 (prohibited practices, final 29 July 2025), C(2025) 5053 (AI system
definition, final 29 July 2025), high-risk classification guidelines **draft** of 19 May 2026. No
final version was listed on the Commission's library page on 2026-12-14.

## Technical Plan

- **What:** `packages/engine/src/full/` (facts, rules, next step, scenarios), `escalation.ts`,
  `confidence.ts`, `extraction.ts`, `knowledge/aia-2026-11-hiring.ts`; additive fields on results.
  **Proven:** same relevance mechanism as `assessment.ts` `isRelevant` (adr-004, adr-006).

## Blast radius

- **Signature change:** `ObligationResult` gains a type parameter (default unchanged) and
  `confidence`; `AssessmentResult` gains `review`; `nextStep` gains an optional second argument.
  `apps/web` imports only `LEGAL_TEST_STEPS`.
- **Architecture:** `pnpm arch`.
- **Legal content:** new provisions and guidance summaries; banned wording tested on every new string.
- **Untrusted input:** answers only, validated against fixed options; unrecognised ids throw.

## Verification (specify-first)

- **Red oracles:** `pnpm exec vitest run src/full src/escalation` before implementation (below).

## Evidence

## Decisions

- Separate full track instead of appending to `FACTS`/`RULES` (adr-006).
- 3-run check on fact extraction, not on rules (adr-005).
- Article 49 applies from 2 August 2026 on its face, but it attaches to systems classified under
  Art. 6, which applies to Annex III from 2 December 2027; registration duties are dated 2 December
  2027 with that reading stated. **For the lawyer to confirm.**
- The legal-content version stays `2026.11` although content was added (an existing test asserts the
  value). Bump it when that test may change.

## Outcome
