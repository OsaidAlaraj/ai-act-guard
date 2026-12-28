# T-065: fix the UX critique findings

**Type:** Small change · **Phase:** design · **Depends on:** T-064 · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-27 | 2026-12-28 |

## Goal

Customers and experts no longer meet the 57 problems an independent UX critic listed
(`docs/review/ux-critique-2026-12-27.md`, kept in the critic's worktree, not in this branch).
Animations and visual direction are unchanged.

## Outcomes, one row per finding

Proof column: **test** = an automated test; **e2e** = the browser suite; **shot** = screenshot of
the running build at 375, 768 and 1280; **code** = changed, not driven in a browser.

| Finding | Outcome | What changed, or why not | Proof |
| ------- | ------- | ------------------------ | ----- |
| F-01 | Fixed | Skipped sections read "not needed"; an out-of-scope result opens on the scope rule | test |
| F-02 | Fixed | Every field is checked and listed; focus goes to the first bad one. An empty link stays allowed: the field is optional | test, e2e, shot |
| F-03 | Fixed | Heading and lead follow the chosen tab | code |
| F-04 | Fixed | One progress count, by section | test, shot |
| F-05 | Fixed | One frame height for signed-out screens; reserved scrollbar space | shot |
| F-06 | Fixed | The open page explains itself and handles a missing token; the unsubscribe page says what happened and where to check | shot |
| F-07 | Fixed | Link limit 2000; tool and company 80. No counters added | code |
| F-08 | Owner | The black square is the placeholder logo. The empty card space was not changed | - |
| F-09 | Partly | Skip link on every page; breadcrumb, header logo and account links are 24px or taller. Checkboxes keep their size, inside a larger label | test, shot |
| F-10 | Fixed | "compliance" removed from product wording; a test keeps it out | test |
| F-11 | Not fixed | Cutting or reordering the front page on phones is a content decision for the owner | - |
| F-12 | Not fixed | The Pause button sits beside the strip, not over it; the faded edge is the moving strip itself, and motion was to stay as it is | shot |
| F-13 | Not fixed | The chat sample and the hiring example are two different invented tools; merging them means a new sample report | - |
| F-14 | Fixed, owner to fill | The price is editable in the website editor (Home, Pricing); "Paid" stays until the owner writes a figure | test |
| F-15 | Fixed | "All fields are required." | e2e, shot |
| F-16 | No change | The two navigations are already labelled "Sections" and "Sections (menu)" | code |
| F-17 | Fixed | The phone menu closes on Escape (already) and on a press outside | code |
| F-18 | Fixed | The description is a three-line box | shot |
| F-19 | No change | Toggle buttons already carry their pressed state | code |
| F-20 | Fixed | The note now says what is read, saved and to use invented details | shot |
| F-21 | Fixed | An unfinished check that comes back says so and points to "Start over" | e2e, shot |
| F-22 | Fixed | "Nothing to quote yet." | code |
| F-23 | Fixed | Source labels are plain text, not pills | test, shot |
| F-24 | Partly | A root error page (not driven: no page fails on demand). No loading page: a root one made protected pages answer 200 before redirecting or refusing, and blanked the check between steps | code, e2e |
| F-25 | Fixed | The rule list opens when nothing applies | test |
| F-26 | Fixed | One primary button on the result | shot |
| F-27 | No change | `/keel` already tells search engines not to index it | code |
| F-28 | Partly | A contents list with links. The long paragraphs of the policy were not rewritten: they are legal text | shot |
| F-29 | Fixed, owner to fill | Company name, address and contact are fields in the website editor (Privacy and policy), shown on the privacy and terms pages once the name is filled. Nothing is invented; no migration | test |
| F-30 | Fixed | "Expert sign-in" and "Page not found" titles | shot |
| F-31 | Fixed | No jargon; one link back to the front page | shot |
| F-32 | Fixed | The area label sits inside the card | shot |
| F-33 | Fixed | The short foot lines up on the text baseline | shot |
| F-34 | Fixed | Headline line height 1.08 | shot |
| F-35 | Partly | Elapsed time, a note after 20 seconds and an honest timeout message. The 240-second limit stays: the local model needs over two minutes | test |
| F-36 | Fixed | Experts and customers count the same rules | test |
| F-37 | Fixed | Owner chose opt-in on 2026-12-29 (changes D13): no case is opened until the person sends it. The log of finished checks can be turned off, on by default | test |
| F-38 | Partly | The result opens on the scope rule. A military-only tool still goes through the later questions, because the lawyer's review reads them | test |
| F-39 | Fixed | See F-04 | test |
| F-40 | Fixed | A report opened from the account is not offered for saving again | code |
| F-41 | Fixed | "Reply from us on <date>" and the date asked | code |
| F-42 | Fixed | The address wraps at sensible points | code |
| F-43 | Fixed | The unsubscribe page links to Settings and no longer promises what it cannot know | shot |
| F-44 | Fixed | `keel-<tool>-report.pdf` and `-dates.ics`, the three verdict words, event titles that say what changes, no past dates | test, e2e |
| F-45 | Fixed | The breadcrumb lines up with the report column | shot |
| F-46 | Fixed | The reading screen is left-aligned | code |
| F-47 | Owner | Same placeholder logo as F-08 | - |
| F-48 | Fixed | "Found in what you added" | code |
| F-49 | Partly | The question no longer says "another". That a Yes skips the hiring question is engine logic and needs a legal review | test |
| F-50 | Fixed | A sentence many open rules share is said once; "read any duty below as: if the rule covers you" | test, shot |
| F-51 | Partly | One column of groups with cards side by side. Each to-do keeps its own "Get help" | shot |
| F-52 | No change | Focus already moves to the email field, seen at all three widths | e2e |
| F-53 | Partly | The chosen to-do is shown in full under the list. The notice is the agreed terms text | code |
| F-54 | Fixed | "Help request: <tool>" and space above the headings | code |
| F-55 | Fixed | The case list starts folded below 1400px | code |
| F-56 | No change | The test case form reads its questions from the same source as the flow; the flow only groups the banned-use ones on one screen | code |
| F-57 | Fixed | Publishing asks first; a refused word marks and focuses its field | test, e2e |

## For the owner

- F-29 fill the company name, address and contact at `/expert/website`.
- F-14 write the price or range for an expert at `/expert/website`.
- F-37 decided: opt-in for the queue; the log is on by default with a box to turn it off. A pre-ticked box is not consent under GDPR, so a lawyer should confirm the basis for the log.
- F-08, F-47 the logo mark.
- F-38, F-49 whether the engine should stop or re-order questions (legal review).
- F-11, F-13 front page length and one invented company.

## Evidence

- `pnpm verify`: 114 files, 1193 tests passed, 1 skipped.
- `env -u DATABASE_URL E2E_PORT=3100 npx playwright test`: 96 passed (20.4m), including a temporary
  drive of the changed pages at 375, 768 and 1280, whose screenshots were looked at and which was
  then deleted. After that run, two spacing rules in `skin.css` changed (sign-in label, unsubscribe
  notice); they were not driven again.
- Not seen in a browser: the error page, the phone menu closing on an outside press, the website
  editor's marked field, the help list's reply marker, the case list at 1280.
