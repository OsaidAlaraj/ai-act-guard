# T-049: Keel UI redesign, finish: one look across the whole site

**Type:** Component · **Phase:** design · **Depends on:** T-044, T-044-2, T-044c, T-045, T-048 · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-19 |           |

## Goal

The redesign branches come together on `t-044-ui-shared-parts`, then every page is critiqued, fixed
and polished, so a visitor and an expert see one visual language on a phone and on a desktop.

## Acceptance criteria

- **C1** — Branches for home, report, question flow and expert are merged · oracle: `git log --merges`.
- **C2** — Critique findings of priority P0, P1 and P2 are fixed or listed under "Left" with a reason.
- **C3** — No page scrolls sideways at 1440 or 375 wide · oracle: screenshot script, `e2e/flow.spec.ts`.
- **C4** — `pnpm verify` and `pnpm e2e` are green.

## What changed

Old stylesheet pruned and retinted to the Keel tokens; the report uses the shared window and reads
on a phone; reading, found and checkpoint screens restyled; expert reasons name the customer in the
third person; no small label above a page headline; on a phone a case page shows the case alone.

## Left

- Each rule row repeats its verdict word beside the disc: the handoff requires the word.
- The long "can't tell yet" list is not grouped by the missing answer (new feature).
- The case page has no page quote or per-rule verdict choice for the expert (new feature).
- The home story shows a fuller product (board, owners) than the report has: agreed design.
- Reviewer agents and negative control not run, by the owner's choice.
