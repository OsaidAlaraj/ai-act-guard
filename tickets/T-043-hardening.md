# T-043: Hardening before publish: legal review fixes, e2e, law gaps, open questions, review pack, reader, PDF

**Type:** Component · **Phase:** Stage A · **Depends on:** T-040, T-041, T-042 · **ADR:** cites adr-001, adr-002

| Started    | Completed |
| ---------- | --------- |
| 2026-12-18 |           |

## Goal

Close the quality gaps found after T-042 so the prototype can be shown to a lawyer: fix what the
legal and correctness reviewers found, prove the whole app end to end, widen what the law
engine covers, make open legal questions visible instead of decided, and bring the PDF in line
with the screen. Customers see fewer wrong "high-risk" and "not high-risk" results and no banned
wording on screen; the lawyer gets a pack to mark agree or disagree.

## Acceptance criteria

Step 1 (review fixes):

- **C1** — A second Annex III area never erases the first; a profiling hiring tool stays high-risk
  with a product or "elsewhere" named · oracle: `packages/engine/src/full/review-t042.test.ts`
  "a second area never erases the first"
- **C2** — Point 2 systems get "can't tell, registered at national level" (Art. 49(5)), not "does
  not apply" · oracle: same file, "registration of point 2 systems"
- **C3** — The product route carries its own date (25(1), vendor question) and no Art. 6(3)
  exception text · oracle: same file, "the product route carries its own date and wording"
- **C4** — Art. 6(1a)-(1c), Art. 43(1), 49(4), 53(2), 54, 73 and the area options follow the
  consolidated text · oracle: same file, "wording the law supports"
- **C5** — Fines text follows Art. 99(6), (6a), the "other" tier and the product-route tier ·
  oracle: same file, "what a breach could cost"
- **C6** — No source label shows banned wording · oracle: `apps/web/src/lib/source-label.test.ts`
- **C7** — A redirected page finishes its row in the reading progress · oracle:
  `apps/web/src/server/read-page.test.ts` "reports a page that redirects"

Step 2 (e2e):

- **C8** — Credit (Annex III point 5) and general-purpose-model paths run entry to result, and a
  credit report shows its ceilings and plain source labels · oracle: `e2e/flow.spec.ts` H10, H11,
  "a credit tool's report"
- **C9** — A general-purpose model provider is escalated (systemic risk: lawyer; otherwise a
  compliance expert) · oracle: `review-t042.test.ts` "not left to the automatic path"

Step 3 (law gaps; provisions from `scripts/gen-knowledge.ts`, never memory):

- **C10** — Article 2 exclusions (2(3), 2(6), 2(8), 2(10), 2(12)) · oracle: `packages/engine/src/full/law-gaps.test.ts` "Article 2"
- **C11** — Annex I Section A vs B (Art. 2(2), 2(13)) · oracle: same file, "Annex I Section A and Section B"
- **C12** — Art. 25(4) supplier agreement, SME/SMC relief (Art. 3(14a), 3(14b), 11(1), 17(2), 99(6), 99(6a)) · oracle: same file, "value chain"
- **C13** — Art. 50(5) and 50(7) details, laws beside the Act as lawyer items · oracle: same file, "Article 50 details"

Step 4 (date question):

- **C14** — Arts 43/47/48, 49, 72, 73, 86 keep their wording and carry "A lawyer has to confirm this
  date" in the reason, a `date-open` variant and a report item; the set is derived from
  `DATE_TO_CONFIRM` and from every reason that says "on its face" · oracle:
  `review-t042.test.ts` "the date a lawyer has to confirm" (red: 3 failed, then green)
- **C15** — `docs/open-legal-questions.md` lists 14 unsettled questions with provision ids and readings

Step 5 (review pack):

- **C16** — `docs/lawyer-review-pack.md` is generated from the engine (`scripts/gen-review-pack.ts`),
  carries "AI draft, not reviewed" and an agree/disagree column; a test fails if the file lags the
  rules or misses a scenario · oracle: `scripts/review-pack.test.ts`
- **C17** — the test-case list shows who wrote each reference answer (the shipped ones say "Not reviewed by an expert")

Step 6 (reader):

- **C18** — benchmark set widened from 12 to 25 cases (13 public pages, proofs checked on the live text on 2026-12-18; `read-validation.json`); offline measure of the text the model is shown: `53 of 53` proofs present before any change
- **C19** — quote matching ignores typographic apostrophes, quotes and dashes (6 of 61 proofs contain them) and still returns the page's own words · oracle: `reading.test.ts` "accepts a quote whose apostrophes…" (red, then green) and "still refuses a quote that differs in a word"
- **C20** — sitemap and privacy-page discovery NOT built: with 53 of 53 proofs already in the text read, no gain is measurable on this set (the proofs were taken from the pages the reader opens, so the set cannot show it either way)
- **C21** — `docs/reader-headless-rendering.md` records cost and risk of browser rendering; not built
- **Benchmark run 2026-12-18** (`AAG_BENCH_CAP=150 AAG_ENV_FILE=apps/web/.env.local pnpm exec tsx scripts/read-bench.ts out.json`, model `gemini-3.5-flash-lite`, 129 of 150 calls). All 25 cases: 46 right, 3 wrong, 8 missed, 119 hints; 7 cases got no reading (API 503/overload on tidio, affectiva, smarteye, descript, heygen, basecamp; hubspot is the expected login wall). The 12 old cases: 28 right, 3 wrong, 5 missed, against the last record of 33 right, 0 wrong, 2 missed (the lost hints are the three cases the API refused).
- The 3 wrong are all on `harvest-no-ai-negative` (usesAi=yes, writesOwnText=generates, hiringUse=no, quoted "Answer project and budget questions directly from your account records"). A/B on that case alone with the quote-matching change reverted: 2 wrong and 3 wrong (two runs); with it: 3 and 2 wrong. So the same wrong hints appear without this branch's reader change: the page or the model changed since the last record, not this change. The case still needs a look (the page may now describe an AI feature).

Step 7 (PDF): the PDF already used the screen's typeface, colours, cover and penalties section, so this was
alignment, not a new design (no samples shown). Checked by rendering the H2 report to images
(`pymupdf`, 60 dpi) and reading pages 2, 3 and 6.

- **C22** — a next step that has no "Because of" line printed "Management and a lawyer ·" and dropped
  its "If it does, these duties follow: …" line; every line now reaches the paper · oracle:
  `report-pdf.test.ts` "shows every line of a next step…" (red: line missing, then green)

Polish pass (new and changed screens; screenshots at 375 and 1280 px before and after, in the scratchpad `shots` folder):

- Checked: the new question screens (Article 2 exclusions, annex area, size, parts, general-purpose model, systemic risk), the result page, "What a breach could cost", the PDF pages. No horizontal scroll at either width, no overlap, long option text wraps, axe passes in the e2e run.
- **C23** — the penalties introduction was one 5-line paragraph; it is now two short paragraphs, on screen and in the PDF · oracle: `review-t042.test.ts` "the penalties introduction reads in short paragraphs"
- Not changed: the question flow, colours, spacing and components (they already follow the quiet design); no new design was needed.
- Seen, not changed (content, not polish): for a provider whose duties are only "can't tell yet", the penalties list shows only the misleading-information ceiling, not the 15 million one.

**Done when:** every oracle is green, `pnpm verify` is green, the full e2e run is green.

## Research

Consolidated text of Reg. (EU) 2024/1689, CELEX 02024R1689-20260727, fetched with
`Accept: application/xhtml+xml` from `https://publications.europa.eu/resource/celex/02024R1689-20260727`;
`scripts/gen-knowledge.ts` regenerated from it gives the committed knowledge file (formatting
differences only). Reviewers: `legal-claims-reviewer`, `correctness-reviewer` (2026-12-18).

## Technical Plan

- **What:** `packages/engine/src/full/rules.ts` (`classify` keeps every named Annex III point; point 2
  national registration; route-aware dates and vendor question), `full/facts.ts` (help and option
  words), `report.ts` (penalty tiers), `apps/web/src/lib/source-label.ts` (new), `ReportBlock.tsx`,
  `report-pdf.ts`, `read-page.ts`, `api/read-page/route.ts`.
  Evidence: `novel — driven via review-t042.test.ts red (15 failed) then green`.

## Blast radius

- **Signature change:** `classify` gains `points`; its only consumers are in `rules.ts`.
- **Question flow:** a hiring tool that names "another listed area" is now asked which one
  (`annexArea`); verified by `full.test.ts` scenario question lists.
- **Irreversible sink:** none. No model call, no database write.

## Evidence

Red: `pnpm exec vitest run packages/engine/src/full/review-t042.test.ts` → `15 failed | 3 passed`.

Red (C9): `expected 'automatic' to be 'lawyer'`. Full e2e: `npx playwright test` → `49 passed (7.5m)`; before: `40 passed, 1 failed, 5 did not run` (the expert journey needs about 51 s against a 30 s default; now `test.slow()`).

Step 3 evidence: the new test file was written before the rules but first run after them; so the
tests were checked by mutation instead: with the exclusion check and the Section B branch disabled
`law-gaps.test.ts` gives `8 failed | 10 passed`, restored `18 passed`. New questions
(`scopeExclusion`, `productSection`, `thirdPartyParts`, `companySize`) changed the question lists of
scenarios H2, H3, H5, H10 and the invented cases in `scripts/cases/`; the e2e axe test now answers the
scope question before the banned-use screen. Full e2e before the last two fixes: `48 passed, 1 failed`
(the axe test, fixed and passing alone).

Benchmark follow-up (2026-12-18, same command, `gemini-3.5-flash-lite`; raw files kept in the session scratchpad, not in the repo):

| View | Cases | Right | Wrong | Missed |
| ---- | ----- | ----- | ----- | ------ |
| Raw, first run | 25 | 46 | 3 | 8 |
| After one rerun of the 6 sites the API refused (5 completed; basecamp still 503) | 25 | 56 | 3 | 3 |
| Harvest relabelled, sublime-text negative added, same rerun | 26 | 57 | 0 | 3 |
| Same, without basecamp (API error) and hubspot (login wall) | 24 | 57 | 0 | 3 |
| The 10 old cases that still mean the same thing (no Harvest, no HubSpot) | 10 | 34 | 0 | 2 |

- The old record is 12 cases: 33 right, 0 wrong, 2 missed. It is **not** matched row for row: two of its cases changed meaning (below) and the set grew.
- Harvest: the live `/features` page now lists "Harvest AI: Answer project and budget questions directly from your account records". The 3 "wrong" hints (usesAi, writesOwnText, hiringUse) came from that page; usesAi=yes is now true. The case was relabelled `harvest-ai-feature-added` and `sublime-text-no-ai-negative` (home page has no mention of AI) is the new negative: 0 wrong.
- A/B on the old Harvest case with this branch's quote matching reverted: 2 and 3 wrong; with it: 3 and 2 wrong. The change is not the cause.
- basecamp-no-ai-negative still returns HTTP 503 from the model on every try (3 of 3 direct calls); it has no reading, so it proves nothing either way.

