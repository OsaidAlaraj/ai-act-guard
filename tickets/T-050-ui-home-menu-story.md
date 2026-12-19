# T-050: home page: the top menu wraps, and the sample windows show things the product does not do

**Type:** Bug · **Phase:** design · **Depends on:** T-045 · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-19 |           |

## Consequence

A visitor sees menu labels broken over two lines, and is shown a task board with owners, progress
and dates that the report does not have, and counts no report would give. Both cost trust on the
first page.

## Reproduction

`https://keel-eu.vercel.app` (main at 5a5cff6):

- at 881, 960 and 1024px every menu label and "Expert sign in" sits on two lines;
- under 700px the logo square is hidden, and the open phone menu starts left of the screen;
- "How it works" shows a To do / In progress / Done board with owners and "2 days ago", and
  "3 rules apply, 2 need one answer" straight after pasting a link (no verdict exists before the
  person confirms answers);
- the hero card counts 2 / 1 / 1; the same sample's report counts 3 / 1 / 38.

## Acceptance criteria

- **C1** — From 375 to 1600px no menu label wraps, nothing leaves the screen, the logo shows, and
  the collapsed menu opens on screen · oracle: `e2e/landing.spec.ts` "the top menu stays…"
- **C2** — The sample windows show the engine's own counts, rules and to-do lanes · oracle:
  `e2e/landing.spec.ts` "the sample windows show only what a real report shows",
  `apps/web/src/server/home-samples.test.ts`

## Red first

The two e2e tests run against the live site, before any change:

```
Error: wrapped at 768            (a measuring fault: the logo square; the test now measures text)
Error: logo at 375               Expected: visible  Received: hidden
Expected pattern: /^3\D+1\D+38\D/
Received string:  "2 apply1 can’t tell yet1 don’t apply"
```

Wrapping itself, driven on the live site: at 881, 960 and 1024px "How it works | Customers |
Sample report | Partners | FAQ | Contact | Expert sign in" were each taller than one line; at 1040
none.

## Technical Plan

- Nav: links move into the menu at 1120px and below (the bar needs about 1040px), labels never
  wrap, the menu hangs from the bar's right edge. `proven — matches apps/web/src/site/home.css`
- `server/home-samples.ts` runs the engine for both sample windows; `page.tsx` passes the result
  down, so no count, rule or step is typed by hand and no rules reach the browser.
  `novel — driven via the built app, screenshots at 1440, 1200, 768 and 375px`
- The story reuses the report's own evidence and to-do styles. Removed: task board, owners, dates,
  the mocked vendor page and its connector line.
- Also fixed in the impeccable polish pass: the sample PDF pages ran over the next heading at
  768px; the hero tally wrapped ragged.

## Blast radius

`sampleFlow` moved to `lib/sample-flow.ts`, `SCOPE_WORDS` to `report/model.ts`, `LANES` to
`report/lanes.ts`. `grep -rn` over apps, packages, e2e, scripts and docs shows every user updated;
removed CSS classes have no users left. No schema, model call or network change.

## Evidence

- `pnpm verify`: 60 files, 675 tests passed.
- `pnpm e2e`: 52 passed.
- Pinned story: content height equals box height for all three scenes at 1440×900, 1200×800 and
  1000×700.
- `impeccable detect` on `Home.tsx`, `ScrollStory.tsx`, `home.css`: `[]`.
- By the owner's choice no reviewer agents ran.
