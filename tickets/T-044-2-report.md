# T-044-2: Keel UI redesign, ticket 2: the report screen on real engine output

**Type:** Component · **Phase:** design · **Depends on:** T-044 (PR #40, stacked) · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-19 |           |

## Goal

The result screen becomes the agreed "Glass" report: headline "N of M rules apply to <tool>.", the
tally of discs with counts, the rules list (disc and word per rule), the selected rule open with
evidence block B (what the page says with the quote highlighted on the left, what the rule says
with a BINDING or GUIDANCE chip on the right, a pivot disc between), the to-do list, a Download PDF
button, and a gloss for legal terms on hover and keyboard focus. Everything is computed from the
engine's output; legal wording comes from the knowledge base.

Effect for customers: the screen says in one sentence how many rules apply, and for any rule shows
the words of their own page next to the provision it is read against.

## Acceptance criteria

- **C1** — The headline counts the engine's rules (scope sentence excluded): "N of M rules apply to
  <tool>."; M is not a literal · oracle: `apps/web/src/components/report/model.test.ts` "headline and order"
- **C2** — Rules are listed applies, then open, then not; the first is selected · oracle: same file
- **C3** — A rule's "what the page says" lists exactly the answers whose removal changes that rule in
  the engine; the page's quote is attached only to an answer the page suggested and the person kept ·
  oracle: same file "what a rule rests on"
- **C4** — "What the rule says" is the cited provision's own text from the knowledge base with the
  legal-content version and its binding label; no banned wording for any rule of any scenario ·
  oracle: same file "what the rule says"
- **C5** — Gloss terms each resolve to an Article 3 provision; each term is glossed once; the
  tooltip is tied by `aria-describedby`, shows on hover and focus and closes on Escape · oracle:
  same file "gloss", `ReportScreen.test.tsx` "gloss"
- **C6** — Real heading levels (one h1, no skipped level) in every scenario; quote text is never
  markup; the pivot has a text alternative · oracle: `ReportScreen.test.tsx`
- **C7** — Contrast: text pairs reach 4.5:1 on every surface the report paints (new literals fail
  closed) · oracle: `report-css.test.ts`
- **C8** — On the running app the headline, the verdict words and the evidence link per rule hold, no
  axe violations · oracle: `e2e/flow.spec.ts` (entry to result; every screen passes axe),
  `e2e/result.spec.ts`

**Done when:** every oracle is green; `pnpm verify` is green; the changed e2e tests are green.

## Research

Source of truth: the design handoff ("UPDATE after critique", "DECISIONS 2026-12-19": evidence B),
`r12-calm-colours.html`, `r19-evidence.html`. The sample's "14 rules" is a sample; the engine has 43
rules, 42 counted (the scope rule is a sentence). The sample's Art. 26 wording is not used.

## Technical Plan

- **What:** `apps/web/src/components/report/` (`model.ts`, `Gloss.tsx`, `Evidence.tsx`,
  `ReportScreen.tsx`), `apps/web/src/app/keel-report.css`; `Result.tsx` renders `ReportScreen`
  (the old tabs, donuts and board are removed); `Report.tsx` exports `downloadReport`. Web only.
- **Why it works:** the screen reads `evaluateFullRules` and the knowledge base; "what rests on
  what" is found by re-running the engine without one answer, not by guessing from wording.
- **Proven / Novel:** `novel — driven via model.test.ts "what a rule rests on" output`;
  `proven — matches apps/web/src/components/keel/Shell.tsx` (window, tabs).

## Blast radius

- **Signature change / deletion:** `Donuts.tsx` (only `Result.tsx` imported it) is deleted; the old
  `.donut*` and `.board` rules in `globals.css` are now unused and left for the polish ticket.
  `grep -rn "Donuts" apps e2e` shows no survivor. `Report.tsx` `download` is renamed and exported as
  `downloadReport`. e2e headings "What applies to" → "N of M rules apply to" in three specs.
- **Irreversible sink:** none (the PDF button posts to the existing `/api/report`).
- **Untrusted input:** page quotes are rendered as text (C6).
- **Legal content:** none added; excerpts and glosses read the knowledge base (version shown).

## Evidence

Contrast (WCAG relative luminance, same formula as `tokens.test.ts`):

```
surface    ink    muted(.68)  accent
white      15.29  6.86        5.27
#faf9f7    14.65  6.72        5.01
#f6f6f9    14.34  6.65        4.89
tint       14.84  6.76        5.08
quote #5e2208 on #f8dccb 9.42; white on ink chip and tooltip 15.29
```

## Decisions

- **M is the engine's count (42), not 14**: the handoff's 14 came from the sample.
- **Gloss text is the Article 3 definition from the knowledge base**, not a written paraphrase:
  the product writes no legal wording of its own. A plainer paraphrase needs a lawyer's text.
- **Gate answers (usesAi, euLink, scopeExclusion)** change every rule, so they are named under a
  rule only when nothing more specific decides it.
- **Provision text that would print banned wording is not shown**; the link to the source is.
- **Evidence connector line**: optional in the brief, not built; the pivot disc and a hidden
  sentence carry the relation.
- **Tabs** (Rules / To do) as in the sample; the question-flow cases (empty evidence) fall out of
  the same code ("What you told us").

## Outcome

(filled at close)
