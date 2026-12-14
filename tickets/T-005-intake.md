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
  robots.txt, 3 redirects); model calls (cap per server run, 3 per reading). Not staged: DNS
  rebinding between check and connect.
- **Untrusted input:** page and description go into the prompt as one JSON string; replies are
  schema-checked, filtered to real options and real quotes, and rendered as text.

## Evidence

Run on the branch: `pnpm verify` 190 tests passed; `node scripts/e2e.mjs` 19 passed.

Real model, invented text with a planted instruction (`ollama:qwen2.5:7b`): the model **did**
suggest emotion recognition, quoting the planted line. The guard against this is that the person
must answer; the quote is shown so they can judge it. Warm reading 20–40 s; first load about 3 min.
