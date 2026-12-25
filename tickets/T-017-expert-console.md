# T-017: Expert console: menu, overview, cases, team and system

**Type:** Component · **Phase:** A · **Origin:** the owner, 2026-12-15 (screens review)

## Goal

The expert is also the site's admin. A fixed side menu reaches every page (Overview, Cases, Test
cases, Team and system); the overview says what needs the expert first; the case list shows what is
waiting and what is answered; the team page shows who can sign in and how the tool is set up.

## Evidence

- Red first: `packages/db/src/cases.test.ts` "the expert console's views" failed
  (`store.listWithState is not a function`), then passed.
- `pnpm verify`: all tests green. `node scripts/e2e.mjs`: new test "the menu reaches every expert
  page…" walks the four menu links (heading, `aria-current`, axe, banned wording), the Answered and
  Waiting filters, and a case opened from the list.
- Screens captured at 1280 and 390 wide with three invented cases.

## Notes

- "Waiting" means no reference answer written yet; "Answered" means at least one part written.
  No schema change: both come from `reference_answers`.
- Team page is read-only and shows no secret: no invite code, no keys. The invite list is changed
  where the site is set up.
- Files moved into the `(console)` route group so one layout checks sign-in and draws the menu; the
  URLs did not change.
