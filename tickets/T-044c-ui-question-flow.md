# T-044c: Keel UI redesign, question flow (start, question step, two missing states)

**Type:** Component · **Phase:** design · **Depends on:** T-044 (shared parts, PR #40) · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-19 |           |

## Goal

Third page ticket of the Keel redesign (design handoff of 2026-12-19, "Glass"). It moves the start
screen and every question step to the glass window, using the shared parts of T-044. It does not
touch the report, the home page or the expert screens.

Effect for customers: `/check` opens on one screen with the link first (before: three steps, a tool
name in a centred field). Each question is one big sentence with option cards, a nine-segment
progress bar, and a right column "Why we ask": the quote from their page, the provision behind the
question with a Binding or Guidance chip, and what is already answered. Two missing states exist:
the link that could not be read, and the question with no page evidence ("You told us").

## Acceptance criteria

- **C1** — A question's source note names the knowledge-base provision of the Article its
  explanation cites, labelled Binding or Guidance from the knowledge base's own flag, never from
  sample wording; a question that names no Article gets no chip · oracle:
  `apps/web/src/lib/why-source.test.ts`
- **C2** — The progress bar has nine segments whatever the number of questions, fills whole
  segments only, and never fills more than the answers given · oracle: `apps/web/src/components/progress.test.ts`
- **C3** — The start screen takes link, tool name and company name on one screen and starts the
  check; an empty name is refused with focus on that field · oracle: `e2e/flow.spec.ts`
  "an empty name stops the step, and typing clears the error"
- **C4** — A link that could not be read shows "We couldn’t read this page." with Try another link
  and Describe the tool instead · oracle: `e2e/reading.spec.ts` (unreadable page case)
- **C5** — Every screen passes axe and has no banned wording · oracle: `e2e/flow.spec.ts`
  "every screen passes axe and has no banned wording"

**Done when:** every oracle is green with its output in Evidence; `pnpm verify` is green (the
hooks-path guard excepted in a worktree); the targeted e2e run is green.

## Research

Source of truth: the design handoff (`design-handoff.md`, sections "UPDATE after critique" and
"DECISIONS 2026-12-19") and the samples `r13-question.html` and `r18-states.html`. Legal text: the
provision ids come from `PROVISIONS_2026_11` (`packages/engine/src/knowledge/aia-2026-11.ts`).

## Technical Plan

- **What:** `components/FlowWindow.tsx` (glass window for the flow), `components/Entry.tsx` (one
  screen), `components/Question.tsx` (flat sheet, option cards), `components/Why.tsx` (right
  column), `components/Progress.tsx` (nine segments, sr-only decision path kept),
  `components/Reading.tsx` (`Notice`: unreadable link), `components/Assessment.tsx` (wiring),
  `lib/why-source.ts`, `app/keel-question.css` (scoped under `.keel-flow`).
  _Proven — matches `apps/web/src/app/keel/Gallery.tsx` (shared parts composed the same way)._
- **Why it works:** the result screen keeps its old shell; only start, reading, notice, questions
  and the checkpoint sit in the glass window, so nothing outside this ticket changes.
- **Verdict disc on answered rows:** the design asks for a small disc on every answered row. An
  answered row shows the "applies" disc style and an unconfirmed or unknown one the "can’t tell
  yet" style; the row's words carry the meaning. _Novel — driven via the running app._

## Blast radius

- **Signature change** → `Notice` gains `link` and `onTryLink` (one call site, `Assessment.tsx`).
- **UX** → start screen (labels changed: "Link to the tool page", "Check this tool"; "Step n of 3"
  is gone), all question steps, notice. e2e helpers `begin` and the specs that typed the old three
  steps are updated in this ticket.
- **Untrusted input** → the quote from the page is rendered as text inside `<mark>`, never as HTML.
- **Legal content** → provisions cited by id; no banned wording added (the e2e banned-wording scan
  runs on every screen).

## Verification (specify-first)

Commands: `pnpm verify` parts run directly (typecheck, prettier, eslint, depcruise, vitest) and
`pnpm exec playwright test e2e/flow.spec.ts e2e/reading.spec.ts e2e/profile.spec.ts e2e/landing.spec.ts`.

## Evidence

Contrast (computed from the tokens, WCAG relative luminance): ink on white 15.35; muted on white
6.85, on tint 6.78, on the note grey 6.62; white on accent button 5.27; accent on tint 5.08;
highlight text on highlight 9.42; input border 3.62 (non-text, needs 3).

## Decisions

Link-first without changing the data model: tool and company names stay required, on the same
screen under the link. Deriving a tool name from the link was weighed and left out: a wrong guess
would be printed in the report.

## Outcome

Shipped: link-first start on one screen, glass question step with nine segments, "Why we ask"
column with Binding or Guidance chip, "Already answered" list with discs, unreadable-link state,
"You told us" state. Evidence: `pnpm exec vitest run` 612 passed (54 files); targeted e2e
(flow, reading, profile, landing) 38 passed then the two remaining failures fixed and re-run green
(2 passed). Four old e2e checks that asserted the old design (fixed-height card, three start
steps) were rewritten to the new screen's intent. Not run: the full e2e suite, mutation tests and
reviewer seats (the user asked to skip them for this build).

**Polish pass (impeccable), same day.** Looked at the built app at 1440x900 and 390x844, with a
real page quote seeded through the saved flow. Fixed: invisible checkboxes on the banned-use card;
unconfirmed AI suggestions listed under "Already answered"; the result screen's missing "Your
answers" button (caught by CI, `e2e/expert.spec.ts`); eyebrow labels; progress shown before the
first question; the older controls on the checkpoint; the phone rail and clipped progress line.
`pnpm exec playwright test`: 50 passed. `impeccable detect` on the changed files: no findings.
