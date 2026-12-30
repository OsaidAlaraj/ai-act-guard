# T-063: new design, stage 1 (dashboards)

**Type:** Component

## Goal

Replace the current look with the design agreed in Figma, built on shadcn/ui, in stages. Stage 1
covers the shared theme, the movement, the dashboard frame, the expert case list and the customer's
saved reports, help requests and settings.

## Acceptance

- The expert console and the signed-in account share one sidebar frame.
- The account is split: saved reports, help requests, settings (approved by the owner).
- Blocks fade in and slide 12px; no movement under reduced motion.
- `pnpm verify` and the account, expert, help, notices, tools and tracker browser tests pass.

## Later stages

Expert inner pages, tools / tracker / help detail, the check flow and report, the public site.

## Done on 2026-12-27

All stages are built on branch `t-063-redesign`: theme, dashboards, expert and account pages,
sign-in, check flow, result, report, front page, privacy, terms and not-found. The T-060 commits
(draft notes off the public pages) are included. Three reviewers ran (accessibility, correctness,
legal copy) and their findings were fixed.

Checks: `pnpm verify` 1148 passed, 1 skipped. Browser tests: 85 of 90 passed in the full run, one
selector failed and stopped the rest of `expert.spec.ts`; after the fix that file passed 8 of 8.

## Open for the owner

- Google's free AI tier may use what is sent to it; the privacy page does not say so.
- "Database hosted in the European Union": one page says it is, another that it is intended to be.
- The terms send questions to a contact form; the company is not named anywhere.
- Turning the front page's top section off in the editor no longer hides the sample result or the
  closing button's note.
- "Delete" on a saved report acts at once, with no question (as before this redesign).
