# T-018: Log of every finished assessment, with a dashboard and downloads

**Type:** Component · **Phase:** A · **Origin:** the owner, 2026-12-15

## Goal

Every assessment a visitor finishes is kept in a log, not only those sent to an expert. Experts
(who are also the site's admins) read it in the console, filter it, open any entry, and download the
data.

## Blast radius

- New table `assessments` (migration `0002`). Nothing is deleted or changed in existing tables.
- The result screen now posts the finished flow to `/api/log` (same guards as `/api/cases`:
  same-origin, size cap, per-caller limits, 5,000-row ceiling).
- The start page's "How your details are used" now says results are logged for the experts.
- Neon is not touched; tests use PGlite in memory.

## Evidence

- Red first: `log.test.ts` ("Cannot find module './log'"), `route.test.ts` and `log-data.test.ts`
  failed before the code, then passed.
- `pnpm verify`: 345 tests. `node scripts/e2e.mjs`: 34 passed; the new test finishes a result that
  needs no expert, finds it in the log, opens it, downloads CSV and JSON, proves a stranger gets 404
  and that the filter reaches the download. Negative control red on the planted word.
- CSV cells that start with `=`, `+`, `-`, `@` are defused (test in `log-data.test.ts`).

## Notes

- One row per distinct result (same hash as the expert queue); showing it again raises `seen`.
- The CSV has no answers; the JSON has the stored input. Both are for signed-in experts only.
- Built on T-017 (the console menu); merge T-017 first.
