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
