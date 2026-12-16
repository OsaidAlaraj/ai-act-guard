# T-015: PDF report in the site's style, and a limit on PDF requests

**Type:** Small change · **Phase:** A · **Origin:** T-014 exit audit finding 2

## Goal

The PDF report looks like the site (IBM Plex Sans, the ring mark, quiet rules, orange only as the
mark) and prints cleanly on A4. One visitor can ask for at most 10 PDFs in ten minutes.

## Evidence

- Red first: `report-pdf.test.ts` "stops one visitor after too many reports, and not another" failed
  (`expected 400 to be 429`), then passed with `REPORTS_PER_VISITOR` and the check in `route.ts`.
- `pnpm verify`: 335 tests passed. `node scripts/e2e.mjs`: 32 passed (built app, font files read
  from `apps/web/node_modules`).
- Rendered a sample report (10 pages) with PyMuPDF: fonts embedded as IBM Plex Sans, footer and page
  count on every page.

## Notes

- Font files come from `@fontsource/ibm-plex-sans`; `next.config.ts` lists them for tracing so a
  deployment ships them. Check the PDF on the first deploy.
