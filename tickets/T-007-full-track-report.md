# T-007: Full track on the screens, and the report

**Type:** Component · **Phase:** Stage A w3 · **Depends on:** T-003, T-004, T-005 · **ADR:** cites adr-006

| Started    | Completed |
| ---------- | --------- |
| 2026-12-14 |           |

## Goal

Both Stage A scenarios (D3) run in the app, hiring included, and the customer can read and
download the whole report (D5).

## Acceptance criteria

- **C1** the screens ask what the full-track engine asks · `apps/web/src/lib/flow.test.ts`
- **C2** a result that needs an expert says so, with the reasons · `e2e/flow.spec.ts`
- **C3** all D5 sections, from one list, for every scenario · `packages/engine/src/report.test.ts`
- **C4** every verdict cites a provision that resolves · `report.test.ts`
- **C5** the PDF has every section and the disclaimer on each page, under 5 s · `report-pdf.test.ts`
- **C6** no banned wording on screen or in the PDF · `report.test.ts`, `report-pdf.test.ts`, e2e

## Blast radius

- **Untrusted input:** the PDF route takes only the saved answers, re-validates them and works
  the verdicts out again; 40 kB limit; same origin only.
- **Legal content:** the next-step tasks (who, what, effort) are new wording and need the
  rulebook owner's sign-off.

## Evidence

```
$ pnpm verify
Tests  213 passed (213)
$ node scripts/e2e.mjs
22 passed
```

Sample hiring report: 8 pages. legal-claims-reviewer: 14 findings, fixed.

## Not done

- D5 evidence links are the answers in "How we reached this"; documents arrive with uploads.
- The effort estimates are rough guesses, labelled as such.
