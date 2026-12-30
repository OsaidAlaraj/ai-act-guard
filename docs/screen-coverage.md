# Screen coverage of the Brightline port

One row for every screen file under `apps/web/src/app`. `screen-coverage.test.ts` reads that folder and fails
when a file has no row, and when a page row names an e2e spec that is missing or never drives its address.

"Result" is the design pass (impeccable critique and polish). It has not been run on any ported screen, so every
row says so. "Widths" and "States" say what was driven in a browser or in the named e2e spec, nothing more.
Hover and pressed looks were not checked.

| File                                        | Result                        | Widths                                     | States looked at                                                                                           | E2E                                                            |
| ------------------------------------------- | ----------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `page.tsx`                                  | not done: design pass pending | 375, 1440 (e2e); 320 to 1600 (header test) | header, sections, FAQ, contact form, sample PDF, motion off and on, glow                                   | landing.spec.ts, glow.spec.ts                                  |
| `privacy/page.tsx`                          | not done: design pass pending | 1440 (e2e axe)                             | contact form; heading and wording                                                                          | landing.spec.ts                                                |
| `terms/page.tsx`                            | not done: design pass pending | 1440 (e2e axe)                             | heading and wording                                                                                        | landing.spec.ts, motion.spec.ts                                |
| `not-found.tsx`                             | not done: design pass pending | 1440                                       | logo leads home; motion off                                                                                | landing.spec.ts                                                |
| `keel/page.tsx`                             | not done: design pass pending | 1440 (e2e axe)                             | every section, tabs by keyboard, ring line count from the engine                                           | keel.spec.ts                                                   |
| `changelog/page.tsx`                        | not done: design pass pending | 1440 (e2e axe)                             | heading and wording                                                                                        | landing.spec.ts                                                |
| `error.tsx`                                 | not done: design pass pending | none                                       | not driven                                                                                                 | none: no page fails on demand                                  |
| `check/page.tsx`                            | not done: design pass pending | 320, 390, 1280, 1440                       | every screen axe; keyboard only; reload; blocked storage; refused file, link, planted text; reduced motion | flow.spec.ts, reading.spec.ts, result.spec.ts, profile.spec.ts |
| `account/page.tsx`                          | not done: design pass pending | 1440                                       | signed out; saved report; changes notice; delete report and account                                        | account.spec.ts, account-track.spec.ts                         |
| `account/open/page.tsx`                     | not done: design pass pending | 1440                                       | open once; expired not looked at                                                                           | account.spec.ts, notices.spec.ts                               |
| `account/report/[id]/page.tsx`              | not done: design pass pending | 375, 1280 (axe)                            | add, edit, done, late; another account refused                                                             | tracker.spec.ts                                                |
| `account/help/page.tsx`                     | not done: design pass pending | 1440                                       | list; empty not looked at                                                                                  | help.spec.ts                                                   |
| `account/help/[id]/page.tsx`                | not done: design pass pending | 1440                                       | thread, files, withdraw not driven; another customer refused                                               | help.spec.ts                                                   |
| `account/settings/page.tsx`                 | not done: design pass pending | 1440                                       | notices on and off; delete account                                                                         | notices.spec.ts, account.spec.ts                               |
| `account/tools/page.tsx`                    | not done: design pass pending | 375, 1440 (axe)                            | empty; add, check again, rename, remove; another account refused                                           | tools.spec.ts                                                  |
| `account/unsubscribe/page.tsx`              | not done: design pass pending | 1440                                       | turn off from the mail                                                                                     | notices.spec.ts                                                |
| `expert/sign-in/page.tsx`                   | not done: design pass pending | 1440                                       | closed to strangers; sign-up with code; refused code                                                       | expert.spec.ts, motion.spec.ts                                 |
| `expert/(console)/page.tsx`                 | not done: design pass pending | 390, 1440 (axe)                            | menu on a phone                                                                                            | expert.spec.ts                                                 |
| `expert/(console)/cases/page.tsx`           | not done: design pass pending | 1440 (axe)                                 | filters; empty; answered                                                                                   | expert.spec.ts                                                 |
| `expert/(console)/[id]/page.tsx`            | not done: design pass pending | 1440 (axe)                                 | changed answer shown; save; mark answered; AI tidy                                                         | expert.spec.ts                                                 |
| `expert/(console)/help/page.tsx`            | not done: design pass pending | 1440                                       | list                                                                                                       | help.spec.ts                                                   |
| `expert/(console)/help/[id]/page.tsx`       | not done: design pass pending | 1440                                       | accept, reply, file, in progress, delivered                                                                | help.spec.ts                                                   |
| `expert/(console)/log/page.tsx`             | not done: design pass pending | 1440 (axe)                                 | rows; CSV and JSON download                                                                                | expert.spec.ts                                                 |
| `expert/(console)/log/[id]/page.tsx`        | not done: design pass pending | 1440 (axe)                                 | opens from the log                                                                                         | expert.spec.ts                                                 |
| `expert/(console)/messages/page.tsx`        | not done: design pass pending | 1440 (axe)                                 | read, archive, filter                                                                                      | expert.spec.ts, notices.spec.ts                                |
| `expert/(console)/test-cases/page.tsx`      | not done: design pass pending | 1440 (axe)                                 | list; export                                                                                               | expert.spec.ts                                                 |
| `expert/(console)/test-cases/[id]/page.tsx` | not done: design pass pending | 1440 (axe)                                 | validation; save; download                                                                                 | expert.spec.ts                                                 |
| `expert/(console)/website/page.tsx`         | not done: design pass pending | 1440                                       | edit, refuse banned wording, picture, reset, undo                                                          | expert.spec.ts                                                 |
| `expert/(console)/team/page.tsx`            | not done: design pass pending | 1440 (axe)                                 | invite with a code; remove                                                                                 | expert.spec.ts                                                 |
| `expert/(console)/error.tsx`                | not done: design pass pending | none                                       | not driven                                                                                                 | none: no page fails on demand                                  |

## Motion

The designed animations live in `bl-base.css`, `bl-work.css` and `bl-check.css`, and in `brightline/glow.tsx` and
`brightline/blades.ts` (the canvas). One rule in `bl-base.css` sets every animation and transition to 0.01 ms when
the visitor asks for less motion; `motion.test.ts` checks that rule and that every script that animates asks for
itself; `e2e/motion.spec.ts` drives the public pages and the check with reduced motion on (a probe that sees motion
when it is off, so a pass means something), and measures layout shift on seven public addresses.
`e2e/glow.spec.ts` checks the canvas draws, and stops drawing for a visitor who asks for less. The signed-in pages
were not driven with reduced motion; the same rule covers them. The old table of animations described the old
stylesheets and was removed with them.

## Consistency

The old stylesheet counts described a stack that is gone. The colours are now tokens in `bl-base.css`;
`brightline-tokens.test.ts` reads them and checks the contrast of text and of control edges.
