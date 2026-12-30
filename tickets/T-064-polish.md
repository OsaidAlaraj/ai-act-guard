# T-064: polish pass over every screen

**Type:** Small change · **Phase:** design · **Depends on:** T-063 · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-27 |           |

## Goal

Finish the current design on every screen (asked for by the owner through the ops session). No new
direction, no behaviour or legal-content change.

## Method

Every screen photographed at 1440, 768 and 375 px by a temporary Playwright script (not committed),
read, fixed and photographed again. `impeccable detect apps/web/src`: 294 files, no findings (source
matching only; page-level rules did not run).

## Screens looked at

- Public: front page, contact errors, privacy, terms, not-found, email-notices page.
- Check: start and its error, questions, check-your-answers, result (rules and to-do), answers drawer.
- Customer: sign-in, open-link, saved reports (full and empty), help list and case, settings, tools
  (empty and full), help / rename / remove dialogs, delete forms, phone drawer.
- Expert: sign-in, overview, cases, case, help list and case, log and log entry, messages, test cases
  and new test case, website editor, team, phone drawer.

## Fixed

- Start screen: each name field shows its own error under it (on a phone "Enter a tool name." sat
  under the company field); the two fields stay level.
- Question step: the disclaimer starts where the buttons start; a long tool name is cut short in the
  top bar instead of breaking it (tablet).
- To-do cards: the effort estimate sits beside "How to do this", not floating mid-row.
- Help case (both sides): the date is on its own line (was ". · asked"); the sidebar keeps "Help
  requests" lit, so the phone bar no longer says "Your account".
- Your tools: title and lead match the other account pages.
- Team: the table no longer overflows a tablet by 224 px.
- Log entry: "Provider", not "provider".

## Not fixed (and why)

- Empty sign-in and contact fields show the browser's own message bubble; replacing it changes
  behaviour.
- "Next step" sits above "Have a lawyer look at it." on the result: part of the approved report design.
- The website editor's publish button floats over fields on narrow screens while scrolling (it is
  sticky by design).
- Not photographed: loading states, hover and pressed states, the expert error page.

## Coverage and motion pass (added on request of the Keel ops session)

- Every screen file and every animation is listed in `docs/screen-coverage.md`;
  `apps/web/src/screen-coverage.test.ts` reads the app folder and fails on a screen without a row.
- `apps/web/src/motion.test.ts` checks the root reduced-motion rule and that scripts which animate ask
  for the setting; `e2e/motion.spec.ts` drives it and measures layout shift on load.
- Fixed here: cream strip under the foot on short public pages; two lines that began in lower case.
- Removed seven animation definitions nothing used. No visible animation removed.
