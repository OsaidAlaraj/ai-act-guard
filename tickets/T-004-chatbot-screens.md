# T-004: Chatbot screens, decision path, motion and browser harness

**Type:** Component · **Phase:** Stage A w1 · **Depends on:** T-002 · **ADR:** cites adr-001, adr-002

| Started    | Completed |
| ---------- | --------- |
| 2026-12-14 |           |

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
$ pnpm verify
Tests  87 passed (87)
$ node scripts/e2e.mjs --twice
6 passed (47.9s) / 6 passed (47.8s)
$ node scripts/e2e.mjs --negative-control
2 failed, 4 passed — negative control: red, good
$ node bench/lighthouse.mjs
performance 82, 92, 93 — median 92 (budget 90), CLS 0
```

Red first: `flow.test.ts` failed to import `./flow` before it existed. The browser spec was written
after the screens, so its red proof is the negative control.

Not verified: DW-1.6 (Osaid's approval of the question screen and motion), a real screen reader,
a real phone.

## Outcome

(filled at close)
