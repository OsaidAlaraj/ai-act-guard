# T-005: Website and description intake

**Type:** Component · **Phase:** Stage A w2 · **Depends on:** T-004 · **ADR:** cites adr-005

| Started    | Completed |
| ---------- | --------- |
| 2026-12-14 |           |

## Goal

The customer gives a product page or a description. The app suggests answers with the words they
came from, so the questions go faster. A suggestion is never an answer.

## Acceptance criteria

- **C1** facts come with a quote that is really on the page · `packages/engine/src/reading.test.ts`
- **C2** private addresses and redirects into them are refused · `apps/web/src/server/fetch-page.test.ts`
- **C3** page text is only in the prompt · `reading.test.ts`, `e2e/reading.spec.ts`
- **C4** nothing is preselected or answered · `flow.test.ts`, `e2e/reading.spec.ts`
- **C5** a different answer is shown as a contradiction · `e2e/reading.spec.ts`
- **C6** the call cap stops a run; under it passes · `apps/web/src/server/read-page.test.ts`

## Research

`.code-foundations/research/2026-12-14-web-scraping-options.md`

## Blast radius

- **Irreversible sink:** outbound fetch of a typed address (guarded, size and time limits,
  robots.txt, 3 redirects); model calls (cap per server run, 3 per reading). The guard checks
  the address inside the connection lookup, so a changed DNS answer is checked again.
- **Untrusted input:** page and description go into the prompt as one JSON string; replies are
  schema-checked, filtered to real options and real quotes, and rendered as text.

## Security review (2026-12-14)

Found and fixed with tests: a deeply nested page froze the server; a 101 reply never settled; a
non-numeric call cap removed the cap; the request body was buffered whole before the size check.
Added: at most 3 readings at once. **Before any public deployment:** a per-client rate limit.

## Evidence

Run on branch `t-007-full-track`, which carries this ticket to `main` (PR #9):

```
$ pnpm verify
Tests  225 passed (225)
$ node scripts/e2e.mjs
25 passed
```

Real model, invented text with a planted instruction (`ollama:qwen2.5:7b`): the model **did**
suggest emotion recognition, quoting the planted line. The guard against this is that the person
must answer; the quote is shown so they can judge it. Warm reading 20–40 s; first load about 3 min.

## Outcome

T-012 (2026-12-15) narrows both risks below without fully closing them. The reading limit is per
visitor only when `AAG_TRUSTED_IP_HEADER` is set (else all share one). The steering filter is a
pattern list, so unknown wording still gets through.

## Open risks

- **Injected page text can still produce a suggestion** (seen with the real model). It never counts
  as an answer and its words are shown, but a follow-up should test a filter for suggestions whose
  quote addresses the reader or the model.
- No per-client rate limit: needed before any public deployment.
