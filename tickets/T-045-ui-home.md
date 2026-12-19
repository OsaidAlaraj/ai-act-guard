# T-045: Keel UI redesign, ticket 4: the home page and the scroll story

**Type:** Component · **Phase:** design · **Depends on:** T-044 (shared parts, PR #40) · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-19 |           |

## Goal

The public front page (`/`) in the agreed "Glass" look: a calm glass workspace, one terracotta
accent, flat buttons, verdict discs always beside their words. One big headline, a link bar that
leads to the check, a cropped report window, and a three-scene scroll story (paste a link, rules
with the quote that shows why, to-do cards). The sections stay: How it works, Customers, Sample
report, Partners, FAQ, Contact (the form still sends), nav and "Expert sign in".

Effect for visitors: a quieter page with no faint text, no eyebrow above headings and no
unmeasured time claim. Other tickets own the report, question and expert pages; this one touches
none of them.

## Acceptance criteria

- **C1** — No heading on the page has an eyebrow or kicker above it, and no text on the page says
  "30 minutes" · oracle: `e2e/landing.spec.ts` (page text)
- **C2** — Heading levels are real: one h1, then h2 per section, h3 inside, no skips · oracle:
  `e2e/landing.spec.ts` axe run (`heading-order`, `page-has-heading-one`)
- **C3** — Content is visible by default: no element is hidden by a script until it is seen; for
  a visitor who asks for less motion, or on a screen under 1000px wide, all three story scenes are
  shown finished, stacked · oracle: `e2e/landing.spec.ts` "the scroll story moves…"
- **C4** — On a wide, tall screen with motion allowed, scroll position alone decides which scene
  shows, and scrolling back shows the earlier one · oracle: same test
- **C5** — A phone (375px) has no sideways scroll and keeps its menu · oracle:
  `e2e/landing.spec.ts` "fits a phone"
- **C6** — Text contrast reaches 4.5:1 on every surface it sits on (numbers in Evidence); focus
  is visible; the connector line has a text alternative · oracle: Evidence table, axe run
- **C7** — Nothing the page prints contains banned wording; sample data is labelled invented ·
  oracle: `e2e/landing.spec.ts` `findBannedWording`
- **C8** — The contact form still sends · oracle: `e2e/landing.spec.ts` (empty form refused) and
  `e2e/expert.spec.ts` inbox flow

**Done when:** `pnpm verify` is green and the oracles above run green. By the owner's choice for
this ticket there are no extra new tests and no reviewer agents; the e2e files that named the old
page were updated.

## Research

Source of truth: the design handoff of 2026-12-19 ("UPDATE after critique" and "DECISIONS
2026-12-19" win) and samples `r14-hero.html`, `r15-scroll.html`, read in full. Values are
re-derived from them.

## Technical Plan

- **What:** `apps/web/src/site/Home.tsx` rebuilt on the T-044 parts (`buttonClass`, `Tally`,
  `VerdictMark`, `.keel-window` classes); new `ScrollStory.tsx` (client) and `home.css`
  (`kh-` prefixed, so the privacy page's older `site-` rules are untouched); `Reveal.tsx`
  deleted; `ContactForm.tsx` restyled; `defaults.ts` loses every `kicker` field and the "Under 30
  minutes" lines, and the headline becomes the agreed sentence. `novel — driven via the running
  page, screenshots at 1440, 1280 and 375px`.
- **Why it works:** every scene is real text in the document, in its finished state. A script
  adds the pinned 300vh track only under `data-live` (≥1000px wide, ≥700px tall, motion allowed);
  each value is then a pure function of scroll position, so it is reversible. Cleanup removes
  every inline value.
- **Story wording:** rule and task wording come from the knowledge base ids `AIA-AnnexIII-4` and
  `AIA-Art26` ((1), (2), (6), (11)), not from the sample file. ScreenWise and Fjord Talent GmbH
  are invented and labelled "Sample data".

## Blast radius

- **Deleted export** `Reveal` (`apps/web/src/site/Reveal.tsx`): only `Home.tsx` imported it.
- **Doc shape**: `hero.kicker`, `how.kicker`, `customers.kicker`, `sample.kicker`,
  `partners.kicker`, `faq.kicker`, `contact.kicker` removed; `hero.describeLead` and
  `hero.describe` added. `overlay()` ignores saved keys that no longer exist and falls back for
  new ones, so a saved page cannot break.
- **Headline**: e2e specs that named the old h1 or `img.site-logo` were updated.
- **Admin content**: a page the admin already saved keeps its own words; "Under 30 minutes"
  lives on only if saved there.
- **Irreversible sink:** none (no model, database write or outbound fetch added).
- **Untrusted input:** page words and the contact message are rendered as text only.

## Verification

See the pull request description for the commands and output.
