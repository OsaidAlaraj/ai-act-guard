# T-026: A smarter website reader, scored on twelve different cases

**Type:** Component · **Phase:** Stage A · **Depends on:** T-021 · **ADR:** cites adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-16 | |

## Goal

The reader turned a plain AI landing page into one hint and told people a site "does not allow
automated reading" when it did. Customers now get more correct suggestions, each with its quote,
and an honest, specific reason when a page cannot be read. Nothing is ever preselected.

## Acceptance criteria

- **C1** — A validation set of 12 different cases (10 real pages fetched 2026-12-16, 2 invented
  descriptions) has hand-written ground truth with a proof sentence each, and a scorer counts
  right, wrong, missed, and false positives on the negative case · oracle:
  `scripts/read-score.test.ts` (fixture `apps/web/src/server/read-validation.json`)
- **C2** — The reader also reads up to 3 same-site pages (product, pricing, security, about, in
  English, German, French, Spanish names); never another host, another language of the site, a
  sign-in page, a file, or a page that redirected off the site · oracle:
  `apps/web/src/server/read-extract.test.ts` "chooseLinks", `read-page.test.ts` "reading more than the first page"
- **C3** — Extraction keeps title, descriptions, JSON-LD, headings and visible text, drops menus,
  footers, hidden text and consent banners, passes on only a real language tag · oracle:
  `read-extract.test.ts` "extractPage"
- **C4** — The prompt asks for one answer per question, a verbatim quote and a confidence; a
  "low" answer is dropped; a page that settled at most one question gets a second look held to the
  same 3-run agreement; disagreement still means no hint · oracle: `packages/engine/src/reading.test.ts` "reading well"
- **C5** — Failures name the real reason: robots.txt (with its line), site refused (401/403/429),
  not found, server error, timeout, unreachable, sign-in page, too little text; each has its own
  sentence; none says robots unless it was robots · oracle: `fetch-page.test.ts`, `read-page.test.ts` "saying plainly…", `apps/web/src/lib/flow.test.ts`
- **C6** — A page over 1 MB (plain or gzip) is read up to the limit, not refused; memory stays
  bounded · oracle: `fetch-page.test.ts` "reads the first part…", "does not unpack a compressed page without limit"
- **C7** — Safety is unchanged: page text only in the prompt as a JSON string, steering on any
  page means no suggestions, http(s) only, private addresses blocked on every hop, robots obeyed
  on every page · oracle: existing `fetch-page.test.ts`, `reading.test.ts`, plus
  `read-page.test.ts` "takes no suggestion when a later page tries to steer"

**Done when:** oracles green, `pnpm verify` green, before/after table below.

## Research

Ground truth was written by reading each fetched page (text saved outside the repo). The
failing message was reproduced as far as possible: flypix.ai's robots.txt allows everything and
`fetchPage` read it, so the false "robots" message could not be reproduced today; the new message
names the robots.txt line that forbids, so a repeat shows its real cause.

## Technical Plan

- **fetch-page.ts** (web): body streamed and cut at 1 MB instead of refused; reasons `refused`,
  `not-found`, `server-error`, `timeout`, `login-wall`, `too-little-text`; robots refusal carries its line;
  returns language, final address and links. · novel — driven via `pnpm exec tsx` probes on real pages (intercom, elevenlabs, runway, clearview, spiegel were all "too-large" before).
- **read-extract.ts** (web, new): outline + cleaned text + link choice. · novel — driven via the bench.
- **read-page.ts** (web): follows up to 3 links (parallel, 20 s total), adds `https://` to a bare address, returns `pages` and a plain `message`. 
- **reading.ts** (engine): prompt, confidence, second look, language line; text limit 8 000 → 24 000 characters.
- **flow.ts** (web, 5 lines, outside the reader): shows the server's `message` when given.
- **scripts/read-bench.ts, read-score.ts**: the scoring harness.

## Blast radius

- **Irreversible sink** — model calls: the bench makes about 40 calls per run to Gemini
  (`gemini-3.5-flash-lite`, free tier, `AAG_BENCH_CAP` 60–90, 6.5 s pause). Run 3 times this
  ticket (baseline, after) ≈ 115 calls. Outbound fetches: 10 public pages plus up to 3 same-site
  pages each, obeying robots.txt. Neon is never touched.
- A production reading now costs 3 calls, or 6 on a thin result (was 3); `AAG_MODEL_CALL_CAP` default 60 means ~10–20 readings per server run.
- **Untrusted input** — extra pages go into the same JSON-string prompt data; steering is checked on the whole text; `message` is a fixed sentence (only a `line N` from robots.txt is passed on); `pages` are path characters only.
- **UX** — only the note text on the start page changes.

## Verification (specify-first)

Oracles above; red first: the new fetch/read tests failed on the old code (5 failures on the first run against the new code showed the changed contracts). Commands: `pnpm verify`;
`AAG_ENV_FILE=… pnpm exec tsx scripts/read-bench.ts out.json`.

## Evidence

Baseline (old reader, 2026-12-16) → after (this branch), same 12 cases, ground truth in
`read-validation.json`:

| Case | Before | After |
| --- | --- | --- |
| tidio-support-chatbot | 0 hints: 0 right, 0 wrong, 2 missed | 2 hints: 2 right, 0 wrong, 1 missed |
| hirevue-hiring | 2 hints: 2 right, 0 wrong, 1 missed | 5 hints: 4 right, 0 wrong, 1 missed |
| zest-credit-scoring | 0 hints: 0 right, 0 wrong, 2 missed | 2 hints: 2 right, 0 wrong, 1 missed |
| affectiva-emotion-ai | 2 hints: 2 right, 0 wrong, 1 missed | 3 hints: 3 right, 0 wrong, 0 missed |
| synthesia-video-generator | 0 hints: 0 right, 0 wrong, 2 missed | 2 hints: 2 right, 0 wrong, 0 missed |
| elevenlabs-voice-generator-heavy | no reading (too-large) | 4 hints: 4 right, 0 wrong, 1 missed |
| harvest-no-ai-negative | 1 hints: 0 right, 1 wrong, 0 missed | 0 hints: 0 right, 0 wrong, 0 missed |
| userlike-german-support | 2 hints: 1 right, 0 wrong, 1 missed | 3 hints: 3 right, 0 wrong, 0 missed |
| smarteye-thin-page | 2 hints: 1 right, 0 wrong, 0 missed | 3 hints: 1 right, 0 wrong, 0 missed |
| hubspot-login-wall | 0 hints: 0 right, 0 wrong, 0 missed | no reading (login-wall) |
| describe-cv-ranker-prelaunch | 4 hints: 4 right, 0 wrong, 0 missed | 5 hints: 5 right, 0 wrong, 0 missed |
| describe-rules-only-scheduler-prelaunch | 1 hints: 1 right, 0 wrong, 0 missed | 2 hints: 2 right, 0 wrong, 0 missed |
| **Total** | 14 hints: 11 right, 1 wrong, 12 missed | 31 hints: 28 right, 0 wrong, 4 missed |
model calls 38 40

Before: the negative case produced a wrong hiringUse=recruitment from a customer testimonial; after: zero hints. The login page now says it is a sign-in page; the 1 MB-plus page is read.
Remaining misses are questions the three runs disagreed on (reported, not suggested): tidio interaction, hirevue/zest profiling, elevenlabs deepfake.

## Decisions

- Disagreement between runs still means no hint (D13.4), also in the second look.
- Confidence is used to drop guesses, not shown to customers.
- Cookie-wall detection was not built: no real cookie-wall page in the set to prove it.

## Outcome

Before 11 right / 1 wrong / 12 missed of 24 expected; after 28 right / 0 wrong / 4 missed.

## Amendment 2026-12-18: agreement rule and link choice

Same 12 cases, Gemini `gemini-3.5-flash-lite`, one run each (model output varies between runs).
`proven — driven via scripts/read-bench.ts`.

| Reader | Right | Wrong | Missed |
| ------ | ----- | ----- | ------ |
| T-026 as shipped (recorded 2026-12-16) | 28 | 0 | 4 |
| Same code, run 2026-12-18 (link fix only) | 31 | 0 real (2 flagged: Harvest, see below) | 2 |
| Two of three runs, any quote | 32 | 2 real (Synthesia) | 1 |
| **Two of three runs, same sentence (shipped)** | **35** | **1 real (Synthesia hiringUse)** | **1** |

- Misses came from the 3-of-3 rule: one silent run, or one whose quote was not verbatim on the
  page, dropped an answer the other runs found (affectiva `emotionOrBiometric`, userlike `usesAi`).
- Two runs agreeing on the value alone let wrong answers through (Synthesia
  `emotionOrBiometric=yes` from "act angry, sad, or thrilled"); requiring the same sentence in both
  removed that one. The remaining Synthesia `hiringUse=workforce` quotes a sentence that does say
  "interviews"; it is a model error that repeats, not a rule gap.
- The Harvest "negative" case is stale: its `/features` page now says "Harvest AI … inside Claude"
  (checked 2026-12-18). Its ground truth needs a different plain non-AI site.
- `chooseLinks` now takes the page language, so a front page at `/` linking into `/en-us/` is
  followed (Workday read 0 extra pages before, 3 now); tours and demos rank last.

## Amendment 2026-12-18 (2): the model chooses the extra pages (T-040)

`pickPages` (engine) shows the model up to 24 ranked same-site links, without tours, demos,
webinars or case studies while other pages remain, and it answers with ids from that list only;
any failure or the call cap falls back to the rank order. It costs one more model call per reading
(four, not three). `proven — driven via scripts/read-bench.ts` and a side-by-side on six real sites.

- Real sites, rank vs model (first three extra pages): Zest rank `/whats-new, /use-case, …` vs model
  `/solutions/credit-underwriting, /solutions/fraud-detection, /use-case/underwriting`; Synthesia
  rank `/information-technology, /sessions, /api` vs model `/sessions, /features/avatars,
  /features/ai-dubbing`; Affectiva rank `/solutions/` vs model `/product/emotion-sdk/`.
- Benchmark, same 12 cases: 33 right, 0 real wrong, 2 missed (rule only, same day: 35 / 1 / 1).
  The difference is inside the variation between runs of the model; this set cannot show a gain.
- A first run let the model pick a case study (SMARTEYE), whose headline became a wrong
  `hiringUse`; case studies and tours are now never offered while other pages remain.
