# T-044: Keel UI redesign, ticket 1: tokens and shared parts

**Type:** Component · **Phase:** design · **Depends on:** none · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-19 |           |

## Goal

First of five tickets that move the customer and expert screens to the agreed "calm glass
workspace" look (design handoff of 2026-12-19: five static samples and a scroll story). This ticket
builds only the shared parts the later screens compose: design tokens, the glass window shell
(rail, top bar, tabs, white inner panel), flat buttons, the verdict disc with its word, and the
tally of discs with text counts. The existing result screen shows the disc, the tally and the new
buttons so they are proven on real engine output; no other screen is redesigned.

Effect for customers: on the result screen each rule's verdict is a disc plus its word, and the
header shows how many rules apply, can't be told yet or don't apply, as counts and never a score.
Later tickets: 2 report on real engine output, 3 question step, 4 home and scroll story,
5 expert desk and case page.

## Acceptance criteria

- **C1** — The verdict word for each of the engine's three verdicts is "Applies", "Can’t tell yet"
  or "Doesn’t apply"; the set is derived from the verdicts the engine produces over every scenario,
  so a new verdict fails closed · oracle: `apps/web/src/components/keel/verdict.test.ts`
- **C2** — The tally counts from a list of verdicts and writes "3 apply · 2 can’t tell yet · 9
  don’t apply"; it holds no number that is not a count · oracle: same file
- **C3** — The verdict disc always renders its word beside the mark; the mark is hidden from
  assistive tech; each verdict has a distinct shape, so colour is never the only signal · oracle:
  `apps/web/src/components/keel/parts.test.tsx`
- **C4** — The tally renders one disc per verdict given (14 for 14) and the counts as text ·
  oracle: same file
- **C5** — Buttons: primary is a solid accent with white text; secondary is white with a 1px
  hairline border; neither has a gradient or a box-shadow in any state · oracle:
  `apps/web/src/components/keel/tokens.test.ts` "buttons are flat"
- **C6** — Every colour token in `keel.css` is either checked in a contrast pair or on a named
  exemption list with a reason; muted text, accent text and the accent on its tint reach 4.5:1 on
  every surface they sit on (white, tint, glass over the glow); graphic marks reach 3:1 · oracle:
  `apps/web/src/components/keel/tokens.test.ts` "contrast"
- **C7** — The shell renders a labelled rail, a top bar, tabs with arrow-key and `aria-selected`
  behaviour, and the inner panel; the current rail item carries `aria-current` · oracle:
  `parts.test.tsx`
- **C8** — Nothing the parts print contains banned wording · oracle: `parts.test.tsx`
- **C9** — On the running app the result screen shows the disc and word per rule and the tally,
  with no axe violations and no banned wording; `/keel` (noindex) shows every part · oracle:
  `e2e/flow.spec.ts` (verdict assertions updated), `e2e/keel.spec.ts`

**Done when:** every oracle is green with its command and output in Evidence; `pnpm verify` is
green; the e2e run is green; every reviewer seat's verdict is recorded.

## Research

Source of truth: `r12-calm-colours.html#rules-clay` and the handoff (scratchpad `samples\`), read
in full. Values below are re-derived from that CSS.

- Tokens as in the sample, except those changed in Decisions.
- Sample disc "Applies" is a gradient with an inset highlight and a drop shadow; the handoff says
  flat and "never 3D" for buttons, so the disc is flat too (Decisions).
- Existing app: IBM Plex Sans, off-white and orange (`globals.css`, 4273 lines), classes such as
  `.rail`, `.tabs`, `.primary` already exist. New classes are all `keel-` prefixed in a new
  `keel.css`, tokens are `--keel-*`; nothing in `globals.css` changes.

## Technical Plan

- **What:** `apps/web/src/app/keel.css` (tokens + part styles); `apps/web/src/components/keel/`
  `verdict.ts` (words, order, counts), `VerdictDisc.tsx`, `Tally.tsx`, `Button.tsx`, `Shell.tsx`
  (`GlassWindow`, `ShellTabs`), `icons.tsx`; fonts Inter and JetBrains Mono added in `layout.tsx`;
  `app/keel/page.tsx` (noindex gallery with invented data); `Result.tsx` uses the disc, tally and
  buttons; `vitest.config.ts` gets `esbuild.jsx: "automatic"` so component tests can render.
  Package: web only.
- **Why it works:** parts are presentational, take the engine's `StepVerdict` and own no legal
  text; counts are computed from the list they are given.
- **Proven / Novel:** `novel — driven via the sample file` (tokens, disc shapes, shell geometry);
  `proven — matches apps/web/src/components/Tabs.tsx:21` (tab keyboard behaviour).

## Blast radius

- **Signature change:** `Result.tsx` `VERDICTS` glyph strings are removed; `e2e/flow.spec.ts:17`
  asserted them and changes with it. `grep -rn "● \|○ \|◐" apps e2e` is run in Evidence.
- **Architecture:** `pnpm arch`; parts import only React and engine types.
- **Irreversible sink:** none. No model call, no database, no outbound fetch.
- **Untrusted input:** none rendered; parts take verdict enums, counts and caller strings as text.
- **Legal content:** none added. The sample's invented Art. 26 wording is not used; the gallery
  uses rule titles from `ruleTitle()`. Banned wording checked (C8).
- **UX:** result screen rule rows and header. Keyboard and screen-reader path: discs are
  `aria-hidden`, the word is text, tally is a labelled group.

## Verification (specify-first)

Red oracles are the test files above, run before any component exists (Evidence).
Commands: `pnpm verify`; `pnpm e2e`.

## Evidence

Red before any component existed (`pnpm exec vitest run apps/web/src/components/keel`):

```
 FAIL  tokens.test.ts  Error: ENOENT: ... apps\web\src\app\keel.css
 FAIL  verdict.test.ts Error: Cannot find module './verdict'
 FAIL  parts.test.tsx  (parse error / missing modules)
 Test Files  3 failed (3)
```

Contrast, computed from `keel.css` by `tokens.test.ts` (ratio of each pair over every surface),
cross-checked with an independent script (WCAG 2.x relative luminance):

```
muted .55 (sample)  white 4.31   tint 4.27   glass 4.16 / 4.15 / 4.16 / 4.18   FAILS 4.5
muted .68 (used)    white 6.86   tint 6.76   glass 6.49 / 6.47 / 6.49 / 6.54
accent #b8481f      white 5.27   tint 5.08   glass 4.63 / 4.59 / 4.63 / 4.71
white on accent     5.27         highlight text #5e2208 on #f8dccb  9.42
```

(glass = `rgba(242,242,246,.74)` over each of the four glow stops on white.)

Green after: `pnpm verify` → 52 files, 609 tests passed; typecheck, prettier, eslint, depcruise clean.

## Decisions

- **Muted text 0.55 → 0.68 alpha** (design handoff, "UPDATE after critique"). The sample's
  `rgba(10,12,28,.55)` measures 4.31:1 on white and 4.15:1 on glass, below AA for body text; 0.68
  gives 6.86 on white, 6.76 on tint and 6.47 to 6.54 on glass over the glow. Functional text is
  12px at least (mono labels 12px); `tokens.test.ts` "type size" enforces it. Ink focus ring on
  every part. Out of scope here by the same update: avatars, the evidence block (the user has not
  picked one of three options), desk rows, the three missing-state screens.
- **Flat disc.** The sample's "Applies" disc has a gradient and shadow; ours is solid ink.
- **Secondary button border, not shadow.** The sample draws the ring with `box-shadow`; the brief
  says no shadow, so it is a 1px border.
- **Typographic apostrophe** in "Can’t" and "Doesn’t", as the rest of the app and e2e use it.

## Outcome

**Before:** verdicts on the result screen were text glyphs (● ○ ◐) and there was no shared look.
**After:** tokens (`keel.css`), glass shell, flat buttons, verdict disc and tally exist, and the
result screen shows the disc and word per rule, the tally and the new buttons. Evidence block,
avatars, desk rows and the three missing-state screens are left to later tickets (the user has
not picked an evidence option).

**e2e:** the earlier background run finished: `pnpm exec playwright test e2e/keel.spec.ts
e2e/flow.spec.ts e2e/result.spec.ts` → `27 passed (5.6m)`. **Not run, by the user's instruction to
skip extra tests:** the Phase 6 reviewers (design, a11y, correctness, patterns), mutation tests and
the e2e negative control; run them before merging.

### Public API (kept stable for later tickets)

All under `apps/web/src/components/keel/`; styles in `apps/web/src/app/keel.css` (`--keel-*`, `keel-*`).

- `verdict.ts`: `VERDICT_WORD`, `VERDICT_ORDER`, `COUNT_WORD`, `countVerdicts(list)`, `tallyText(counts)`.
- `VerdictDisc.tsx`: `<VerdictDisc verdict />` (disc and word), `<VerdictMark verdict size?="sm" />` (disc only).
- `Tally.tsx`: `<Tally verdicts={StepVerdict[]} />`.
- `Button.tsx`: `<Button variant="primary"|"secondary" />`, `buttonClass(variant)` for links.
- `Shell.tsx`: `<GlassWindow rail={{label, items}} bar tabs?>children</GlassWindow>`, `<ShellTabs label tabs active onSelect />`.
- `icons.tsx`: `<Icon name="home"|"doc"|"list"|"users"|"download" />`.
- `/keel` (noindex) shows every part; later tickets may delete it.
