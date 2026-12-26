# T-057: Report extras — answer effect, open items by question, calendar file, GDPR Article 35 line

**Type:** Component · **Phase:** Phase 1 · **Depends on:** none · **ADR:** cites adr-006

| Started    | Completed |
| ---------- | --------- |
| 2026-12-26 |           |

## Goal

The report tells an SME owner how much each answer mattered, which question to answer to settle
what is still open, puts the law's dates into their calendar, and notes where the provider's
information feeds a data protection impact assessment. Plain UI, existing parts only (a redesign
follows).

## Acceptance criteria

- **C1** — Under each answer in "How we reached this" (screen and PDF) a line gives the number of
  rules whose verdict would be different if only that answer were different (every other answer
  kept; "I don't know" is not counted as a different choice; the scope row is not counted). The
  section says what the number means. · oracle: `packages/engine/src/effects.test.ts`,
  `apps/web/src/server/report-pdf.test.ts`
- **C2** — "What is missing" groups the open rules by the unanswered question: what one answer can
  settle, and what needs it together with other answers, found by evaluating the engine. Every open
  rule appears. The same groups show under "Can't tell yet" on the report screen. · oracle:
  `packages/engine/src/effects.test.ts`, `apps/web/src/components/report/ReportScreen.test.tsx`
- **C3** — The report has a button that downloads a `.ics` file holding exactly the dates of "Your
  deadlines", valid per RFC 5545 (CRLF, folding at 75 octets, escaped text, UID, DTSTAMP), each
  description saying "Indicative assessment, not legal advice". · oracle:
  `apps/web/src/lib/calendar.test.ts`, `ReportScreen.test.tsx`
- **C4** — "Laws that apply alongside the AI Act" carries one line on the Article 35 GDPR
  assessment (Article 26(9)), citing AIA-Art26, exactly when Art26 is not "does not apply". ·
  oracle: `packages/engine/src/effects.test.ts`

**Done when:** every oracle is green; `pnpm verify` is green; reviewer verdicts recorded (adr-003).

## Research

- Article 26(9): knowledge base `AIA-Art26` (`packages/engine/src/knowledge/aia-2026-11-hiring.ts`):
  "Where applicable, deployers of high-risk AI systems shall use the information provided under
  Article 13 of this Regulation to comply with their obligation to carry out a data protection
  impact assessment under Article 35 of Regulation (EU) 2016/679 or Article 27 of Directive (EU)
  2016/680."
- RFC 5545: https://www.rfc-editor.org/rfc/rfc5545 (sections 3.1 folding, 3.3.11 TEXT escaping,
  3.6.1 VEVENT). Recalled, not fetched; the test asserts the structural rules.

## Technical Plan

- **What:** `packages/engine/src/effects.ts` (answer effects, open-question groups);
  `report.ts` (reasoning, missing, smallprint); `apps/web/src/lib/calendar.ts`;
  `ReportScreen.tsx` (calendar button, groups under "Can't tell yet"); `report-pdf.ts` (text blocks
  of the reasoning section).
- **Why it works:** both counts come from `evaluateFullRules` with one answer replaced; the
  calendar reads the report's own timeline section, so it cannot hold a date the report does not.
- **Proven / Novel:** proven — matches the replace-one-answer loop of `flips` in `report.ts`.

## Blast radius

- **Untrusted input** → the tool name goes into the `.ics` as escaped TEXT only; no model call.
- **Legal content** → AIA-Art26; banned-wording check over every scenario.
- **UX** → report screen (header button, Rules tab), full report sections, PDF.

## Verification (specify-first)

See Evidence.

## Evidence

Red, before implementation:

```
$ npx vitest run effects.test.ts calendar.test.ts ReportScreen.test.tsx report-pdf.test.ts
Error: Cannot find module './effects'
Error: Cannot find module './calendar'
AssertionError: H1: expected false to be true            (calendar button)
AssertionError: ... to contain 'Questions that would settle these'
AssertionError: ... to contain 'every other answer stayed the same'
 Test Files  4 failed (4)
```

Green:

```
$ pnpm verify            (pre-commit hook)
 Test Files  96 passed (96)
      Tests  1112 passed | 1 skipped (1113)
$ pnpm exec playwright test e2e/result.spec.ts
 3 passed, 1 failed (the new test expected a "yes" option the question does not have)
$ pnpm exec playwright test e2e/result.spec.ts -g "calendar file"     (after the locator fix)
 1 passed (1.8m)
```

Not run: the rest of the e2e suite, mutation tests, reviewer seats, import of the `.ics` into a
calendar program.

## Decisions

- "Affected" means "a different choice would change the verdict", not "removing it changes it":
  removal hides an answer whenever two answers each settle the same rule.
- The calendar file is made in the browser: no route, no new dependency.

## Outcome
