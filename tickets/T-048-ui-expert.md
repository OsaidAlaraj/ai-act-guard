# T-048: Keel UI redesign, ticket 5: expert sign-in, desk and case page

**Type:** Component · **Phase:** design · **Depends on:** T-044 · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-19 |           |

## Goal

The expert area moves to the agreed "calm glass workspace" using the shared parts of T-044: the
console sits in the glass window (rail, top bar, white panel), sign-in is a flat white card, the case
list becomes the desk (one big sentence, tabs with counts, white case rows with disc and verdict
word, a five-segment step bar, overlapping avatars, outline "Open case"), the case page has three
columns (queue, the case, your answer) and the empty desk has its own state. Handoff:
`design-handoff.md` sections "UPDATE after critique" and "DECISIONS 2026-12-19"; samples
`r17-cases`, `r16-expert`, `r18-states`.

Effect for an expert: the same actions as before (sign in, read the queue, write the reference
answer, mark a case answered), in the new look, with the state of each case readable as words.

## Acceptance criteria

- **C1** — Case rows have no edge bar; the verdict is a disc plus its word; the step label is only
  "Step N of 5" · oracle: `e2e/expert.spec.ts` (finished case shows "Step 5 of 5"), screenshot.
- **C2** — One person has one avatar fill everywhere, from `#5b6b8c`, `#0b7a6e`, `#b5523a`, white
  initials 11.5px, each ≥ 4.5:1; the fill is stable across address case · oracle:
  `apps/web/src/app/expert/people.test.ts`
- **C3** — The empty desk shows a disc, "No cases are waiting for you." and a link to answered
  cases · oracle: `e2e/expert.spec.ts` (Waiting filter with nothing waiting).
- **C4** — Every expert page still opens from the rail (`aria-current` on the current place, counts
  in the link's name), with no axe violation and no banned wording · oracle: `e2e/expert.spec.ts`
  "the menu reaches every expert page".
- **C5** — Headings are real: one `h1` per page, groups and cards `h2`, no level skipped.
- **C6** — The finish action tells the truth about what it does (see Decisions) and has an undo
  state ("Move back to waiting") · oracle: `e2e/expert.spec.ts` first test.

**Done when:** oracles green with output in Evidence; `pnpm verify` green; expert e2e green.

## Research

- Existing flow: an expert writes a reference answer per part and marks the case answered
  (`actions.ts` `saveAnswers`, `markAnswered`). `grep -rn "markAnswered" apps` shows nothing is sent
  to the company and there is no thread of notes; the customer never sees an expert verdict.
- A case has no per-person assignment and no "waiting on the company" state; rows therefore group
  into "Needs your review" and "Answered".

## Technical Plan

- **What:** `ConsoleShell.tsx` replaces `ConsoleNav.tsx` (rail icons, bar with account), new
  `desk.css`, `DeskRow.tsx`, `Avatar.tsx`, `people.ts`, `case-standing.ts` (counts from the engine,
  five-step derivation); `cases/page.tsx` and `[id]/page.tsx` and `sign-in/page.tsx` redrawn;
  `case-state.ts` also returns the experts who wrote on each case; three rail icons added to
  `keel/icons.tsx`. Package: web only.
- **Step bar, derived from real data:** 1 received · 2 described · 3 reference answer started ·
  4 every part answered · 5 marked answered.
- **Proven / Novel:** `novel — driven via the sample files`; tab and rail behaviour
  `proven — matches apps/web/src/components/keel/Shell.tsx`.

## Blast radius

- `ConsoleNav` renamed to `ConsoleShell`: `grep -rn ConsoleNav apps e2e docs` shows only the layout.
- `e2e/expert.spec.ts` changed: the cases list is no longer a table (`row` → `listitem`), "No cases
  match" became the empty-desk sentence when nothing is waiting.
- Pages not redrawn (overview, log, test cases, team, messages, website) keep their inner styles
  inside the new panel. Dead `.console-side`, `.console-main`, `.side-menu` rules remain in
  `globals.css` and `console.css`; removed in the polish ticket to avoid conflicts with the other
  page tickets.
- No model call, no database change, no outbound fetch. Untrusted text (tool, company, address)
  renders as text only.

## Verification (specify-first)

`pnpm verify`; `pnpm exec playwright test e2e/expert.spec.ts`.

## Evidence

Contrast, WCAG 2.x relative luminance (script run in this session):

```
muted .68 on white 6.85 · ink .9 on white 15.35 · accent #b8481f on white 5.27, on tint 5.08
error text #8a3416 on tint 7.84 · white on accent 5.27 (hover #a33f1a 6.40)
white on avatar #5b6b8c 5.35 · #0b7a6e 5.22 · #b5523a 4.96
```

The unfilled step segments (#e3e3e9, 1.28:1) are decorative: the bar has the text alternative
"Step N of 5" and the same words are printed beside it.

## Decisions

- **No company-facing send.** The design's "Send to <Company>" with "<Company> will see this
  verdict and your note. You can take it back until they open it." needs a send, a company-side
  view and a notes thread; none exists. Showing that sentence would be false. The button stays
  "Mark as answered", the line beside it says "Nothing is sent to <Company>. The case leaves Waiting
  here, and you can move it back at any time.", and the undo is "Move back to waiting". **Gap:**
  a real send with take-back, and a notes thread, are a product ticket.
- **Groups** are "Needs your review" and "Answered" (what the data knows). "Remind" is not built
  (no reminder exists).
- **Headline disc** of a row is the engine's position for the case: Can’t tell yet while any rule
  is open, else Applies, else Doesn’t apply.
- **Rail icons** inbox, globe and flask added to the shared set; the rail names carry waiting and
  unread counts.

## Outcome

Before: orange-and-paper console with a side menu and a table of cases. After: glass window,
desk with rows, three-column case page, flat sign-in. Not done: log, test cases, team, messages,
website inner pages; narrow-screen polish; the company send.
