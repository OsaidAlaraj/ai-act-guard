# T-016: Run on Neon when DATABASE_URL is set

**Type:** Small change · **Phase:** A (going online)

## Goal

The app keeps its data in Neon (EU Frankfurt) when `DATABASE_URL` is set, and in the local folder
otherwise. Nothing else changes: the same tables, the same migrations, applied at start.

## Blast radius

- **Neon is written only by the running app**, after the owner puts `DATABASE_URL` in Vercel or
  `.env.local`. No test and no command in this ticket connects to Neon; tests keep PGlite.
- Code: `packages/db` (`openDb`, `openRemoteDb`), `apps/web/src/server/expert.ts` (`database()`).
  New dependency: `pg` (+ `@types/pg`).

## Evidence

- `packages/db/src/open.test.ts`: a URL picks Neon, blank or missing picks local; the local path
  opens with its tables. Neon itself is **not driven here** (no project yet): first deploy checks it.

## Owner steps

Create the Neon project (EU Frankfurt), put its pooled connection string in `DATABASE_URL` on
Vercel, and set the other variables in `.env.example`.
