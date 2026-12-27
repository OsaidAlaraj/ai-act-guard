# Screen coverage of the polish pass (T-064)

One row for every screen file under `apps/web/src/app`. `screen-coverage.test.ts` reads that folder and fails
when a file has no row. No `loading.tsx` exists.

Widths are screenshots. "focus" means Tab through up to 70 stops at 1440 and every stop showed a change;
it does not judge how strong the ring is. Hover and pressed looks were not checked on any screen.

| File | Result | Widths | States looked at |
| --- | --- | --- | --- |
| `page.tsx` | polished | 375, 768, 1440 | focus; validation (contact form); motion on and off. Short-page foot rule does not apply; no empty, loading or error state looked at |
| `privacy/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Static page |
| `terms/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Static page |
| `not-found.tsx` | polished | 375, 768, 1440 | focus. Fixed: cream strip under the foot |
| `keel/page.tsx` | checked, nothing to fix | 375, 768, 1440 | focus. Parts page |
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

| Where | What it does | Timing | Only transform or opacity | With reduced motion | Note |
| --- | --- | --- | --- | --- | --- |
| `site/home.css` `kh-in` (hero words and text) | headline words arrive one by one, then the text under them | 0.6s, cubic-bezier(.22,1,.36,1), 60ms apart, rest from 0.45s | yes | stops | Text fades in on load; all of it is in place about 1.2s after the page. Kept: asked for |
| `site/home.css` `kh-in` (`.kh-rise`) | sections rise as they scroll into view | tied to scrolling | yes | stops | only in browsers with scroll timelines |
| `site/home.css` `kh-drift` | the strip of examples moves sideways | 30s, linear, endless | yes | stops | has a Pause button and pauses on hover |
| `site/home.css` `kh-fill` + `.kh-tabs` | the how-it-works line fills and the step advances | 6s, linear | yes | no auto-advance (driven) |  |
| `site/home.css` `kh-blink` | typing caret | 1s, steps, 5 times | yes | stops |  |
| `site/home.css` `.kh-panel`, `.kh-btn`, tabs, FAQ mark | cross-fade, hover colour, mark turns | 0.2s to 0.5s | no: colour and shadow too | instant | repaint only, no layout |
| `site/Motion.tsx` (script) | numbers count up when seen | frame by frame | text only | does not run |  |
| `components/glow/Grainient.jsx` (WebGL) | gradient background | frame by frame while visible | canvas | still picture |  |
| `keel-question.css` `rise`, `.swap` (`slide-in`, `slide-back`) | the question window and each new question arrive | 0.4s to 0.6s | yes (opacity, translate) | stops |  |
| `keel-question.css`, `keel-report.css`, `skin.css`, `shadcn.css` hovers | colour, border and shadow on hover and choice | 0.2s to 0.4s | no: paint only | instant |  |
| `skin.css`, `shadcn.css`, `keel-report.css` `rise` | cards, panels and report tabs rise in | 0.4s to 0.6s, up to 0.3s delay | yes | stops |  |
| `expert/console.css` | row hover colour, section mark turns | 0.14s, 0.16s | colour and transform | not applied at all |  |
| `globals.css` `rise`, dialog, `.drop`, `.option`, progress | alerts, dialogs and choices ease | 0.16s to 0.45s | mostly; colour on choices | instant |  |
| `globals.css` `.bar i`, `pdf-fill` | progress bars | 0.7s; 8s | yes (transform) | instant |  |
| `globals.css` `spin` (`.scan`) | reading spinner | 1.1s, endless | yes (rotate) | hidden, the word Reading shows instead | only while loading |
| `globals.css` `ring-draw` | tick ring after sending | 0.9s | no: stroke | stops |  |
| `components/ui/sheet.tsx`, `tooltip.tsx` | drawer slides, tooltip fades | 0.3s to 0.5s | yes | instant |  |
| `components/ui/sidebar.tsx` | sidebar collapse | 0.2s, linear | no: width and left | instant | moves layout only when someone collapses the sidebar (Ctrl+B) |
| `components/ui/button.tsx`, `input.tsx`, `badge.tsx`, `skeleton.tsx` | hover and focus ease, loading pulse | 0.15s; 2s pulse | no: paint only | instant |  |

Removed: `site-rise`, `site-pop`, `site-slide`, `site-fill`, `site-draw`, `site-drop` and `console-pulse`.
Nothing used them. No animation a visitor can see was removed.
