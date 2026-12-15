# T-019: Front page

**Type:** Component · **Phase:** Stage A · **Depends on:** none · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-15 |           |

## Goal

A visitor who lands on the site learns in one screen what the tool does, how it works and what
they get, and has one way in. The tool itself moves from `/` to `/check`; `/` is the front page.
This is the tool's own front page, not a marketing site.

## Acceptance criteria

- **C1** — `/` shows the product question, how it works, what you get and where the answers
  come from, with no banned wording and no accessibility violations · oracle:
  `e2e/landing.spec.ts` "the front page explains the tool…"
- **C2** — "Check your tool" leads to `/check`, where the question flow starts · oracle: same test.
- **C3** — The front page fits a 375 px phone with no sideways scrolling and the button in view ·
  oracle: `e2e/landing.spec.ts` "the front page fits a phone…"
- **C4** — The whole customer flow still works from `/check` · oracle: `node scripts/e2e.mjs`.

**Done when:** every oracle is green; `pnpm verify` is green.

## Technical Plan

- **What:** `apps/web/src/app/page.tsx` is the front page; the old home moves to
  `apps/web/src/app/check/page.tsx`; styles `.land*` in `globals.css`; the not-found link and
  every `goto("/")` in `e2e/` now point to `/check`.
- **Why it works:** a static server page with one link; the flow is unchanged.
- **Proven / Novel:** `proven — matches apps/web/src/app/page.tsx (the old home)`.

## Blast radius

- Any bookmark or link to `/` now lands on the front page, one click from the old start page.
- No schema, engine or gateway change.
