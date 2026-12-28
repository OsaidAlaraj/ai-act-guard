# Screen coverage of the polish pass (T-064)

One row for every screen file under `apps/web/src/app`. `screen-coverage.test.ts` reads that folder and fails
when a file has no row.

Widths are screenshots. "focus" means Tab through up to 70 stops at 1440 and every stop showed a change;
it does not judge how strong the ring is. Hover and pressed looks were not checked on any screen.

| File | Result | Widths | States looked at |
| --- | --- | --- | --- |
| `page.tsx` | polished | 375, 768, 1440 | focus; validation (contact form); motion on and off. Short-page foot rule does not apply; no empty, loading or error state looked at |
| `privacy/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Static page |
| `terms/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Static page |
| `not-found.tsx` | polished | 375, 768, 1440 | focus. Fixed: cream strip under the foot |
| `keel/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Parts page |
| `error.tsx` | checked, nothing to fix | 375, 768, 1440 | Added in T-065. Not driven: no page fails on demand |
| `loading.tsx` | checked, nothing to fix | 375, 768, 1440 | Added in T-065. Not driven: pages render too fast to see it |
| `check/page.tsx` | polished | 375, 768, 1440 | focus (start, question, result); validation (start); error (bad input). Loading (reading a link) not looked at |
| `account/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus; empty (no reports); signed out and signed in; delete dialog |
| `account/open/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Expired-link error not looked at |
| `account/report/[id]/page.tsx` | polished | 375, 768, 1440 | focus; saved and overdue. Fixed: reason line began in lower case. Save error not looked at |
| `account/help/page.tsx` | polished | 375, 768, 1440 | focus. Empty and error not looked at |
| `account/help/[id]/page.tsx` | polished | 375, 768, 1440 | focus. Error not looked at |
| `account/settings/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus; delete-account form. Save error not looked at |
| `account/tools/page.tsx` | polished | 375, 768, 1440 | focus; empty; rename and remove dialogs |
| `account/unsubscribe/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus; no-token state only |
| `expert/sign-in/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus; validation; wrong-field error |
| `expert/(console)/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus; drawer on phone |
| `expert/(console)/cases/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Empty not looked at |
| `expert/(console)/[id]/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Save error not looked at |
| `expert/(console)/help/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Empty not looked at |
| `expert/(console)/help/[id]/page.tsx` | polished | 375, 768, 1440 | focus. Error not looked at |
| `expert/(console)/log/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Empty not looked at |
| `expert/(console)/log/[id]/page.tsx` | polished | 375, 768, 1440 | focus |
| `expert/(console)/messages/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Empty not looked at |
| `expert/(console)/test-cases/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus; empty and filled |
| `expert/(console)/test-cases/[id]/page.tsx` | polished | 375, 768, 1440 | focus; validation; saved. Fixed: error began in lower case |
| `expert/(console)/website/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus; all three page tabs. Phone: the Publish button floats over the list (left as is). Refused-wording error not looked at |
| `expert/(console)/team/page.tsx` | polished | 375, 768, 1440 | focus |
| `expert/(console)/error.tsx` | checked, nothing to fix | 375, 768, 1440 | one button, seen with a temporary throw |

## Motion

Reduced motion: one rule in `globals.css` stills every CSS animation and transition; `e2e/motion.spec.ts`
drives the public pages and the check with it on. The signed-in pages were not driven for this; the same rule
covers them. Layout shift on load measured 0.0000 on the seven public addresses (not measured while using
the pages, nor signed in). Focus and keyboard users get the same motion as anyone.

| Where | What it does | Timing | Only transform or opacity | With reduced motion | Note | Played in a browser (375, 768, 1440) |
| --- | --- | --- | --- | --- | --- | --- |
| `site/home.css` `kh-in` (hero words and text) | headline words arrive one by one, then the text under them | 0.6s, cubic-bezier(.22,1,.36,1), 60ms apart, rest from 0.45s | yes | stops | Text fades in on load; all of it is in place about 1.2s after the page. Kept: asked for | played and finished |
| `site/home.css` `kh-in` (`.kh-rise`) | sections rise as they scroll into view | tied to scrolling | yes | stops | only in browsers with scroll timelines | played and finished |
| `site/home.css` `kh-drift` | the strip of examples moves sideways | 30s, linear, endless | yes | stops | has a Pause button and pauses on hover | runs (endless) |
| `site/home.css` `kh-fill` + `.kh-tabs` | the how-it-works line fills and the step advances | 6s, linear | yes | no auto-advance (driven) |  | played, finished, step advanced |
| `site/home.css` `kh-blink` | typing caret | 1s, steps, 5 times | yes | stops |  | played and finished |
| `site/home.css` `.kh-panel`, `.kh-btn`, tabs, FAQ mark | cross-fade, hover colour, mark turns | 0.2s to 0.5s | no: colour and shadow too | instant | repaint only, no layout | played |
| `site/Motion.tsx` (script) | numbers count up when seen | frame by frame | text only | does not run |  | not timed separately |
| `components/glow/Grainient.jsx` (WebGL) | gradient background | frame by frame while visible | canvas | still picture |  | covered by `e2e/glow.spec.ts` |
| `keel-question.css` `rise`, `.swap` (`slide-in`, `slide-back`) | the question window and each new question arrive | 0.4s to 0.6s | yes (opacity, translate) | stops |  | question window and new question rise in; the side slide never plays (see below) |
| `keel-question.css`, `keel-report.css`, `skin.css`, `shadcn.css` hovers | colour, border and shadow on hover and choice | 0.2s to 0.4s | no: paint only | instant |  | played on hover and focus |
| `skin.css`, `shadcn.css`, `keel-report.css` `rise` | cards, panels and report tabs rise in | 0.4s to 0.6s, up to 0.3s delay | yes | stops |  | played and finished (`.rise > *` in `shadcn.css`: no screen uses it) |
| `expert/console.css` | row hover colour, section mark turns | 0.14s, 0.16s | colour and transform | not applied at all |  | on screen and hovered; no event recorded for row hover or the section mark: not confirmed |
| `globals.css` `rise`, dialog, `.drop`, `.option`, progress | alerts, dialogs and choices ease | 0.16s to 0.45s | mostly; colour on choices | instant |  | dialog and choices played; `.alert`, `.drop`, `.attached` not reached by the script: not confirmed |
| `globals.css` `.bar i`, `pdf-fill` | progress bars | 0.7s; 8s | yes (transform) | instant |  | bar: no screen uses it. PDF fill: the new report screen shows a busy button instead |
| `globals.css` `spin` (`.scan`) | reading spinner | 1.1s, endless | yes (rotate) | hidden, the word Reading shows instead | only while loading | spinner shown while reading a link; its turn was not recorded |
| `globals.css` `ring-draw` | tick ring after sending | 0.9s | no: stroke | stops |  | the sent panel appears; the ring did not animate: see below |
| `components/ui/sheet.tsx`, `tooltip.tsx` | drawer slides, tooltip fades | 0.3s to 0.5s | yes | instant |  | phone drawer slides; tooltip: never shown by any screen |
| `components/ui/sidebar.tsx` | sidebar collapse | 0.2s, linear | no: width and left | instant | moves layout only when someone collapses the sidebar (Ctrl+B) | not played: no button collapses it on a computer (Ctrl+B only, not driven) |
| `components/ui/button.tsx`, `input.tsx`, `badge.tsx`, `skeleton.tsx` | hover and focus ease, loading pulse | 0.15s; 2s pulse | no: paint only | instant |  | button eases played; input, badge and skeleton parts: no screen shows them |

No animation or definition was removed or changed. Seven definitions that nothing uses (`site-rise`, `site-pop`,
`site-slide`, `site-fill`, `site-draw`, `site-drop`, `console-pulse`) are still there.

Every finite animation that played also finished; nothing was left stuck. The PDF, sidebar and some account
widths are the thinnest: the script could not click some steps at every width.

For the owner to decide (left as found):

- The side slide between questions (`slide-in`, `slide-back`) never plays: the page no longer has the `flow`
  class it needs. It was already so on `dev` before the redesign.
- The tick ring after "Talk to an expert" (`ring-draw`) does not animate: the logo there has no circle to draw.
- Layout shift: 0.065 at most, when the "Keep this report?" card appears above the report tabs; 0.023 on a
  phone when the how-it-works step advances. Both are under the usual 0.1 limit.

## Consistency

Stylesheet values, counted with `python scripts/design-values.py`, before and after (measure:
`docs/brand/component-rules.md`; only values within 2px of the rule were folded):

| Value | Before | After |
| --- | --- | --- |
| Font sizes | 56 | 36 |
| Font weights | 6 | 2 |
| Corner radii | 23 | 18 |
| Spacings | 48 | 39 |
| Line heights, shadows, hard-coded colours | 18, 26, 38 | unchanged |

Measured in the browser afterwards: every signed-in page heading is 32px, every text field 44px high.
Form errors share one look (danger colour, a mark, words). Retry messages use one wording.

Not unified, plainly:

- Buttons are still several classes with their own heights (32 to 44px) and are not one shared component.
- Public and flow headings are 40px but the flow uses weight 400 and the legal pages 500.
- Section headings are 22, 18 and small 13px labels, by role.
- The stylesheets still hold rules for classes no screen uses, which inflates the counts.
- Hard-coded colours and shadows were left.
- Field errors sit under the field (check, add a tool, sign-in link); longer forms show one line by the button.
