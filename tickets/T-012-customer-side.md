# T-012: Finish the customer side of Stage A

**Type:** Component · **Phase:** Stage A end · **Depends on:** T-011 · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-15 |           |

## Goal

The last customer-side pieces of Stage A: reading is safe to leave running, the person sees a
profile of their company and tool build up (D14), the report names the model (D5.11), and the
speed thresholds (adr-001) are measured.

## Acceptance criteria

- **C1** one visitor cannot start unlimited page or document readings ·
  `apps/web/src/app/api/read-page/route.test.ts`
- **C2** a text that tries to steer the model yields no suggestion, and the screen says why; an
  ordinary product text still does · `packages/engine/src/reading.test.ts`
- **C3** a profile card fills in as answers land, marks unconfirmed facts, and offers
  "Is this you?" with edit at a checkpoint; no chat · `e2e/profile.spec.ts`, `apps/web/src/lib/profile.test.ts`
- **C4** screen report and PDF name the model used, or say none was · engine and web tests
- **C5** `bench/` measures the adr-001 thresholds that need no paid model

## Decisions

No questions were put to the user (their instruction); each choice is recorded here.

- The reading limit is 20 readings per visitor per 10 minutes, held in memory. Without
  `AAG_TRUSTED_IP_HEADER` all visitors share one bucket (as for sign-in, T-009).
- A steering passage anywhere drops every suggestion, not only the one quoting it: a planted line
  can ask for a fact and point at an innocent sentence. The cost of a false alarm is only that the
  person answers without suggestions. No model call is made for such a text.

- The card sits beside the question on screens 1100px and wider. The "Is this you?" checkpoint is
  the answer-check screen itself, so no extra step; narrower screens show the card there, below the
  answers. Company and tool names are edited in place, so fixing a typo loses no answer.
- D14 also names company size and sector. The legal test asks no size, and asks about sector only
  as "public body" and "wider rules", which the card shows. Nothing else is asked just to fill it.
- A vendor's "we classify this tool as …" is read as ordinary text.
- Screenshots: `docs/screenshots/t-012-profile-*.png`.

## Open risks

- The filter is a list of patterns. Wording it does not know still gets through; the guard that
  holds is that a suggestion never counts as an answer and shows its words.

## Evidence

On this machine, 2026-12-15, built app:

```
$ pnpm exec tsx bench/speed.ts
next question: p95 1019 ms over 115 (budget 4000)
PDF: worst 1254 ms over 9 (budget 5000)
$ node bench/lighthouse.mjs
median 97 (budget 90)
```

Not measured: model cost per assessment (needs a paid model) and Lighthouse on the report screen,
which has no address of its own to open.

## Outcome

All five criteria built. Not done: model cost per assessment (needs a paid model).
