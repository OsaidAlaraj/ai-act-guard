# T-004: Chatbot screens, decision path, motion and browser harness

**Type:** Component · **Phase:** Stage A w1 · **Depends on:** T-002 · **ADR:** cites adr-001, adr-002

| Started    | Completed |
| ---------- | --------- |
| 2026-12-14 | 2026-12-14 |

## Goal

An SME owner can go from the entry page through the engine's questions to a sourced result in the
browser, with no model call and nothing sent to a server. Phase 1 of
`.code-foundations/plans/2026-12-14-stage-a.md`; lighter review as the plan's working rules say.

## Acceptance criteria

DW-1.1 to DW-1.9 of the plan. Oracles: `apps/web/src/lib/flow.test.ts`, `e2e/flow.spec.ts`,
`scripts/e2e.mjs --negative-control` and `--twice`, `bench/lighthouse.mjs`.

## Decisions

- Phase 1 has no website reading, so the entry card asks for company, tool and an optional link
  instead of brief 8.3's Website / Not public yet switch. The switch returns with Phase 2.
- One route: the entry card and the persona card are one shared element, so it can fly.
- Lighthouse is judged on the median of three runs (single runs ranged 82 to 93 on one build) and
  runs locally, not in CI. The frame-stall assertion is also skipped on CI runners.
- "What would change this" (dashed alternative path) is Phase 3.

## Blast radius

- Untrusted input: company, tool, link and stored answers are rendered as React text only; stored
  state is re-validated through the engine (`restore`), and a bad value starts over.
- No irreversible sink: no network calls, no database, no model.

## Evidence

```
$ pnpm verify            (pre-commit, on each commit)
$ node scripts/e2e.mjs
11 passed
$ node scripts/e2e.mjs --negative-control
negative control: red on the planted word
$ node bench/lighthouse.mjs
performance 96, 97, 96 — median 96 (budget 90), CLS 0
```

Red first: `flow.test.ts` failed to import `./flow`; the step-result, focus, typed-text and
narrow-screen tests failed before their fixes. Broken on purpose: a dead Change button and
`reducedMotion="never"` each turned one test red. A busy port turns the negative control into a
failure.

## Review

Correctness, accessibility and design, one pass each, on d8b4557. Their findings are fixed in
dec7303 and the commit after it, except the one below. Not re-reviewed.

Not met or not verified: DW-1.8 is measured for the entry page only (the result exists only after
answering, which the Lighthouse script does not drive); DW-1.6 (the owner's approval of the question
screen and motion); a real screen reader; a real phone.

## Redesign (2026-12-14)

The owner did not like the UI/UX of the first build. Branch `t-004-redesign` replaces the look from the
reference images: sentence entry, question deck, dial for the legal test, octagram on the result.
This departs from the design brief's Decision Path layout and needs the owner's approval. 12 browser
tests pass; Lighthouse median 91. Not reviewed by the review agents.

## Outcome

Before: no screens. After: the chatbot scenario runs from entry to result in a browser, with the
browser harness in CI. Shipped in PRs #5, #6 and #7; the owner asked for the merge on 2026-12-14.

## Closing review (2026-12-14)

The owner tried the screens and asked for the merge (PRs #5, #6). The redesign was then reviewed:

- correctness-reviewer: 3 medium, 2 low findings (form sent before the script loads; "Not known" on
  a step never asked; blocked storage crashes the page; "about 1 more" on the last question; an open
  duty hid one that applies).
- a11y-reviewer: 9 findings (reflow, dial fade and dot contrast, focus under the action bar and
  persona panel, hidden field labels and errors, step state shown by colour or size only).

All fixed in PR #7 with tests in `flow.test.ts` and `e2e/flow.spec.ts`
(`proven — driven`):

```
$ node scripts/e2e.mjs
17 passed
$ pnpm verify
Tests  147 passed (147)
```

Not done: design-reviewer (the look is the owner's own choice over the brief).
