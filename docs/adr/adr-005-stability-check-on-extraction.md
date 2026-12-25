# ADR-005: The 3-run stability check covers fact extraction, not the verdict rules

**Status:** Accepted by default (2026-12-15, T-013: nothing built contradicts the decision; the owner or the rulebook owner may reverse it) · **Date:** 2026-12-14

**Exception (T-013):** gpt-5 models accept only their default temperature, so "temperature 0" below
cannot hold for them. For those models the 3-run agreement check is the only guard, and more cases
may escalate.

## Context

D13.4 says each assessment's verdict step runs 3 times at fixed settings, and a disagreement
escalates the case. Since ADR-004 verdicts come from deterministic rules: running them 3 times can
never disagree, so the check as written would be theatre. The only non-deterministic step is the
model reading a website or document into fact hints.

## Decision

- The **model's fact extraction** runs 3 times (same input, temperature 0, through `ModelPort`).
- The engine compares the runs with `compareExtractions`: a fact is suggested only if at least
  two of the three runs give the same value and quote the same sentence, and no run gives another value (all three giving it needs no matching quote) (amended 2026-12-18: the bench
  showed one silent run, or one whose quote was not on the page, losing answers the others found:
  `read-validation.json` cases affectiva and userlike). A fact only one run gives is dropped, and
  only **different values** are a disagreement (amended 2026-12-17, review note J1: omissions sent nearly
  every link to a lawyer for questions that did not matter).
- The `disagreement` rule sends a case to a lawyer only when the disagreed fact was asked and the
  person answered "I don't know"; its reason names the question (escalation rulebook version 2).
- The caller passes the disagreeing fact ids into the assessment as `disagreements`; the engine never
  calls the model itself.
- Running the 3 extractions belongs to the intake ticket (Phase 2), under its spend and call caps.

## Consequences

- Meets D13.4's intent ("same input, same result") where instability can actually occur; Stage B
  counts extraction disagreements against it.
- Costs 3 extraction calls per assessment (ADR-001 budget already includes them).
- **Invariant:** if a later change lets a model decide any verdict, the 3-run check must cover that
  step too.

## Alternatives considered

- **Run the rules 3 times:** always agrees; rejected.
- **Let a model judge the verdict step 3 times:** breaks ADR-004 (deterministic verdicts).
- **One extraction run:** drops D13.4's check entirely.
