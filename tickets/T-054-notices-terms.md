# T-054: Put the two notices back and add draft terms

**Type:** Small change · **Phase:** Stage A · **Depends on:** none · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-25 |           |

## Goal

A customer sees "Not legal advice." under every question, can read how their details are used before
starting, and can read draft terms of use.

## Also in this ticket

Owner, 2026-12-25: a pricing section (free check, paid lawyer consultation, quote for large firms) with its
Contact-us choices, and a privacy draft rewritten to match the code. Oracle: `apps/web/src/site/pricing.test.ts`.

## Acceptance criteria

- **C1** — the question card says "Not legal advice." · oracle: `apps/web/src/components/notices.test.tsx`
- **C2** — the start page has "How your details are used" · oracle: same file
- **C3** — a draft terms page is an editable page, in the sitemap, `llms.txt` and the footer ·
  oracle: same file (the sitemap check derives its list from `PAGE_KEYS`)

## Technical Plan

- `Question.tsx` (`Sheet`), `Entry.tsx`: restore the wording removed in commit 4ec77d6, rewritten to
  match the routes today. proven — matches `apps/web/src/app/api/log/route.ts`, `api/cases/route.ts`
- `site/defaults.ts`, `app/terms/page.tsx`, `sitemap.ts`, `seo.ts`, `admin-actions.ts`: terms follows
  the privacy page. proven — matches `apps/web/src/app/privacy/page.tsx`

## Open (owner and lawyer)

- Company name, address and real contact email are placeholders.
- Terms and privacy text are drafts until a lawyer reviews them.
- A home page saved by the admin keeps its old footer: add the terms link there by hand.
