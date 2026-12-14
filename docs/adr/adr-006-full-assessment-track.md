# ADR-006: The full assessment is a second track next to the transparency track

**Status:** Accepted · **Date:** 2026-12-14

## Context

The hiring scenario and the Art. 5 screen (D13.1, both scenarios) need many new facts and rules. The
plan asked to only append to `FACTS` and `RULES`. That cannot hold together with "existing tests pass
unchanged": the chatbot scripts must be asked exactly their old questions, and `rules.test.ts`
enumerates every combination of `FACTS` (10 facts, about 59 000 runs; 20 more facts would not finish).

## Decision

- `FACTS`, `RULES`, `nextStep` and `evaluateRules` stay the transparency track, unchanged in meaning.
- A new **full track** covers both scenarios: `FULL_FACTS` (includes every `FACTS` entry),
  `FULL_RULES` (includes every `RULES` entry), `nextFullStep`, `evaluateFullRules`, `runFull`.
  A chatbot user answers "none of these" at the high-risk question and gets Art. 50 and Art. 4 plus
  the Art. 5 screen; a hiring user gets the high-risk duties per role.
- `FullAssessmentResult` is a superset of `AssessmentResult`; the next-step logic is the same
  relevance rule as ADR-004, extended to reason variants and fact-driven escalation rules.
- Both tracks return `confidence` on every obligation and a `review` level on the result.
- Lane A moves to the full track by calling `nextFullStep` and `runFull`; rendering stays generic.

## Consequences

- Nothing renamed or removed; T-001/T-002 behaviour is unchanged.
- Two catalogues exist until the web app uses only the full track; a later ticket can then retire the
  transparency track and its tests.
- The transparency track's `review` covers only what that track assesses: it never screens Art. 5 or
  high-risk, so its `automatic` is not a clearance. The product flow must use the full track.
- **Invariant:** legal rules shared by both tracks are defined once (`RULES`), never copied.

## Alternatives considered

- **Append to `FACTS`/`RULES` and edit the old tests:** breaks the plan's DW-4.4 and T-002's
  recorded behaviour.
- **A `scenario` flag chosen before question 1:** forces the customer to classify their own tool,
  which is what the assessment is meant to do.
