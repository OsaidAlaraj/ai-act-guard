# ADR-007: The vendor checklist is stored behind a port

**Status:** Accepted · **Date:** 2026-12-25

## Context

A deployer answers Full / Partial / None per item about its tool's vendor (T-053). The answers belong to the customer and must be
kept with the saved report when the customer is signed in. Accounts (PR 47) are not on this branch, and the checklist has to work
without an account first.

## Decision

`packages/engine/src/ports.ts` declares `ChecklistStorePort` (`load(reportKey)`, `save(reportKey, answers)`) and the type
`ChecklistAnswerMap`. The engine ships an in-memory adapter for tests; `apps/web/src/lib/checklist-store.ts` ships the
browser-session adapter. An account-backed adapter implements the same port later. The engine never combines answers: no total,
percentage or score exists anywhere (PRODUCT.md, D5). Answers from outside (storage, a POST body) are parsed by
`parseChecklistAnswers` to known item ids and the three answers; the rest is dropped.

## Consequences

The screen does not know where answers live. Item ids are `<ruleId>:<n>`: renumbering an item in the checklist table drops the
saved answer for it, which is the safe failure (the customer is asked again). Later adapters must keep that parse.

A failed `save` rejects (never swallowed): the screen then tells the person the latest answer
is not kept beyond this page. An adapter that hides a failure would hide that notice; the browser adapter's test covers both ways.

## Alternatives considered

Put answers in `Flow` and `sessionStorage` directly: no seam for accounts. Store them in the database now: accounts are not
merged and the prototype writes nothing to Neon from this ticket.
