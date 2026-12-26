# T-060: remove the draft note from the privacy and terms pages

**Type:** Small change · **Phase:** design · **Depends on:** none · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-26 |           |

## Goal

The privacy and terms pages no longer show "Draft. A lawyer will review this text…", and their date
line no longer says "Draft of". Asked for by the owner on 2026-12-26.

**Open risk, accepted by the owner:** no lawyer has reviewed these texts. They still contain
bracketed gaps (company, legal basis, retention) and say the product is a prototype.

## Acceptance criteria

- **C1** — `/privacy` shows no "A lawyer will review this text" · oracle: `e2e/landing.spec.ts`
  "the privacy page shows no draft note, and the contact form refuses an empty message"

## Technical Plan

- **What:** `apps/web/src/site/defaults.ts` (web): `status` is empty, `updated` reads "Last updated …".
- **Why it works:** both pages render the note only when `doc.status` is non-empty.
- **Proven:** matches `apps/web/src/app/privacy/page.tsx` (`{doc.status && …}`).

## Blast radius

- A page already published from the page editor keeps its own saved `status` and `updated`; this
  change edits the defaults only.
