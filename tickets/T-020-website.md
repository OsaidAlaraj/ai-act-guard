# T-020: Public website the admin controls

**Type:** Component · **Phase:** Stage A · **Depends on:** T-017, T-018 · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-15 | |

## Goal

A one-page website with its own identity in front of the tool: a bar with How it works,
Customers, Partners, Sample report, FAQ and Contact; a button to the tool (`/check`, its own page)
and a button for experts to sign in; a privacy and policy page; a contact form whose messages
reach the admin; and a sample PDF made by the tool for an invented company. The admin controls
all of it from the console: every word and picture, who may sign in, and the inbox. It replaces
the one-column page of T-019.

## Acceptance criteria

- **C1** — `/` is a one-page site whose bar links all lead to sections on the page, with a button
  to `/check` and one to `/expert/sign-in`; no accessibility violations, no banned wording ·
  oracle: `e2e/landing.spec.ts` "the front page is one page of sections…"
- **C2** — `/privacy` is a draft that says a lawyer will review it, and the front page fits a
  375 px phone with a working menu · oracle: `e2e/landing.spec.ts` (two tests)
- **C3** — `/sample-report.pdf` is a PDF made by the tool's own report for an invented company
  (not Northstar), free of banned wording · oracle: `server/sample-report.test.ts`,
  `e2e/landing.spec.ts`
- **C4** — A contact message is stored for the admin; empty, bad-address, cross-site, non-JSON,
  oversized and scripted (filled trap field) messages are not · oracle:
  `app/api/contact/route.test.ts`
- **C5** — The admin can change any word, add/remove/reorder list items, hide a section, upload
  and remove a picture, and reset; the page shows it at once · oracle: `e2e/expert.spec.ts` "the
  admin runs the site…"
- **C6** — Saving refuses wording the product never uses (naming the field), a link that is not
  `/`, `#`, `https://` or `mailto:`, a picture that was not uploaded, a changed shape, and a page
  over the size cap · oracle: `site/doc.test.ts`
- **C7** — A picture is accepted only by its bytes (PNG, JPEG, GIF, WebP; never SVG or HTML), is
  served with `nosniff` and a sandboxing CSP · oracle: `site/image.test.ts`, `e2e/expert.spec.ts`
- **C8** — The admin adds a person with a one-time code (hashed, 7 days); they sign up with it,
  see no Website or Messages, are sent away from `/expert/website`, cannot add people, and lose
  access the moment they are removed · oracle: `packages/db/src/site.test.ts`,
  `e2e/expert.spec.ts`
- **C9** — Addresses set where the site is hosted stay admins and cannot be removed or demoted
  in the console · oracle: `app/expert/admin-actions.ts` (`person()` refuses them); e2e shows the
  hosted admin with no change buttons.

**Done when:** every oracle is green; `pnpm verify` and `node scripts/e2e.mjs` are green.

## Technical Plan

- **What:** `packages/db`: tables `staff`, `messages`, `site_content`, `site_images`, migration
  `0003`, stores in `site.ts`. `apps/web/src/site/`: shipped words (`defaults.ts`), shape check
  and overlay (`doc.ts`), picture kind (`image.ts`), the page (`Home.tsx`, `ContactForm.tsx`,
  `Prose.tsx`). Routes: `/`, `/check`, `/privacy`, `/media/[id]`, `/sample-report.pdf`,
  `/api/contact`. Console: Messages, Website (generic editor over the page's JSON), people on
  the Team page; roles in `server/expert.ts` (`roleOf`, `currentAdmin`).
- **Why it works:** a page is a JSON document with the shape of its shipped words; the editor
  walks the JSON, the server refuses any change of shape, so a saved page cannot break the page.
- **Proven / Novel:** `proven — matches packages/db/src/log.ts (store style) and
  apps/web/src/app/api/log/route.ts (route guards)`; sign-in form fix: `novel — driven via e2e:
  a wrong invite code emptied the email and password fields (React clears action forms)`.

## Blast radius

- `/` changes from the tool to the front page; the tool is `/check`. Every `goto("/")` in `e2e/`
  moved to `/check`.
- New tables and a migration; no change to cases, the log, the engine or the gateway.
- The Next server-action body limit is raised to 2 MB for picture uploads (admin only).
- Contact messages are personal data: the privacy page says so; the prototype should still be
  used with invented data.

## Not built

- Email notice of a new message (the admin reads the inbox in the console).
- A history of page edits; Reset returns to the shipped words only.
- Final privacy text: a lawyer reviews the draft before real customers.
