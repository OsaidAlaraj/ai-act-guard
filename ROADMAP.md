# Roadmap (master list)

Updated 2026-12-25. One place for everything done, waiting, in progress, not done, and only an idea.
Facts come from `git log`, `gh pr list` (repo OsaidAlaraj/ai-act-guard) and the branches named below.
Detail lives in `PLAN.md` (stages), `WORK-ITEMS.md` (open tickets) and `tickets/`.
Owner column: user, lawyer, assistant.

| Section | What                                                  |
| ------- | ----------------------------------------------------- |
| A       | Done and merged to main                               |
| B       | Built, waiting to be merged (PR or branch)            |
| C       | In progress                                           |
| D       | Not done, but we meant to                             |
| E       | Ideas only                                            |
| F       | Waiting on the user                                   |
| G       | Name, parked and not agreed; doc housekeeping         |

## A. Done and merged to main

Merging main publishes the site (auto-deploy to Vercel), so nothing below B is merged until the user says Publish.

| What                                                                     | PRs          | Source                   |
| ------------------------------------------------------------------------ | ------------ | ------------------------ |
| Engine: chatbot notice and AI literacy, hiring track, escalation rules   | 1, 4         | T-002, T-003             |
| Screens, redesign, intake from a link or text, full track, report, upload | 5, 6, 10, 12 | T-004 to T-008, T-011   |
| Expert dashboard and console, assessment log, Neon wiring, PDF with limit | 11, 16 to 19 | T-009, T-015 to T-018   |
| Customer side, testing side (Azure route, case runner), Gemini provider  | 13, 14, 22   | T-012, T-013, T-021      |
| Exit audit record for Stage A, gate fix, design brief                    | 2, 3, 15     | T-014                    |
| Site and name Keel, rebuilt PDF, calmer question card, site copy         | 23, 24       | T-024, T-025             |
| Smarter website reader (12 cases), link following, engine reader fixes   | 25, 27, 38   | T-026, T-028, T-039      |
| Console polish, vendor-duty question, Frankfurt server, phone polish     | 26, 28 to 37 | T-027, T-029 to T-038    |
| Hardening: reader, report coverage (t-040 to t-043)                      | 39           | T-043                    |
| Keel UI: tokens, shell, report, question flow, home, expert, polish      | 40 to 45     | T-044 to T-049           |

Counts (command: `gh pr list --repo OsaidAlaraj/ai-act-guard --state merged --limit 100 --json number --jq length`): 40 merged, 5 closed unmerged (7, 8, 9, 20, 21), 2 open (46, 47). The Stage A requirement set (D3) is built; its exit audit has dispositions still pending the owner (T-014).

## B. Built, waiting to be merged

| What                                                       | Where                                  | Status                              | Owner     | Source                          |
| ---------------------------------------------------------- | -------------------------------------- | ----------------------------------- | --------- | ------------------------------- |
| Customer accounts, saved reports (sign-in by email link)   | PR 47, branch `t-046-accounts`         | Merged ([PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48)); accounts stay closed on the live site until mail is set up | user | T-046 |
| Home menu no longer wraps; sample windows match the report | PR 46, branch `t-050-home-menu-story`  | Merged ([PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48))                | user      | T-050                           |
| Tell a customer which saved reports the law changed        | branch `claude/t-048-track-law-changes-aae02d` | Merged ([PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48))                  | user      | T-051, adr-007 (snapshot)       |
| Engine gaps: 5 new rules, 39 provisions, KB 2026.12        | branch `claude/engine-gaps-d2f836`     | Merged ([PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48))                  | user      | T-052, engine-gap-research      |
| Fix guidance, size, 18 templates, vendor checklist         | branch `claude/t-053-fix-guidance-3519ff` | Merged ([PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48))                   | user      | T-053, adr-007 (checklist port) |
| Help case: customer and expert messages and files          | branch `all-features` (from `claude/t-047-help-case-f3013e`) | Done on the branch, not published, waiting for the layout decision; migration 0006 not run on Neon | user | T-047 |
| Company tools list: several AI tools per account           | branch `all-features` (from `claude/tools-inventory-9a29d0`) | Done on the branch, not published, waiting for the layout decision; migration 0007 not run on Neon | user | T-054 (tools list; the notices ticket has the same number) |
| To-do tracker: owner, due date, status, note per to-do     | branch `all-features` (from `claude/todo-tracker-cdd017`) | Done on the branch, not published, waiting for the layout decision; migration 0008 not run on Neon | user | T-055 |
| AI-lawyer rounds: stress test with a local model (not a lawyer) | branch `claude/t-044-ai-lawyer-rounds-6876e1` | Docs and a small tool, no PR | user    | `docs/ai-lawyer-rounds.md`      |
| New brand samples                                          | branches `claude/new-brand-uiux-898ab4`, `claude/brand-identity-2-0c9ae5`, `claude/brand-identity-35a68a`, `claude/t053-uiux-3e8857` | Samples for the professor, nothing live | user | `docs/brand/requirements.md` |

`all-features` holds main plus T-047, T-054 (tools list) and T-055, tested together, with their migrations renumbered 0006, 0007 and 0008 (all additive: new tables and one new nullable column). Nothing from it is published and none of the three migrations has run on Neon; run them in that order when the layout is decided.

Merge order that avoids conflicts: PR 47, then T-051 and T-047; T-052 before T-053. Two ADRs on two branches both took the number 007 (snapshot, checklist port): renumber one when the second merges.

## C. In progress

Started 2026-12-26, none merged or published.

| What                                                                 | Status                   | Where                              |
| -------------------------------------------------------------------- | ------------------------ | ---------------------------------- |
| "Your answer affected N rules"; "cannot tell" grouped by answer; calendar file; data protection line (Art 26(9)) | Built, not yet merged | branch `t-057-report-extras` (T-057) |
| Email for a new contact message; email for a law change, with consent; page edit history | In progress | branch `t-058-mail-history` (T-058) |
| Longer time limit for the mutation test's first run                  | In progress: committed, not yet run on GitHub | branch `t-056-lawyer-items` |
| One list of everything a lawyer has to check (`docs/lawyer-checks.md`) | In progress: waits for the two rows above | branch `t-056-lawyer-items` |

| What                                              | Status                       | Owner     | Source                |
| ------------------------------------------------- | ---------------------------- | --------- | --------------------- |
| T-052 engine gaps: lawyer review of new rules     | Built, review pending        | lawyer    | T-052                 |
| T-053 fix guidance: owner decisions (below, D)    | Built with defaults          | user      | T-053                 |
| T-047 help case: owner decisions O1 to O12        | Built with defaults, on `all-features` | user | T-047            |
| Brand identity: three whole-page samples          | Collecting requirements      | assistant | `docs/brand/requirements.md` |
| This docs sweep                                   | Done when committed          | assistant | this file             |

## D. Not done, but we meant to

| What                                                                                         | Status              | Owner     | Source                          |
| -------------------------------------------------------------------------------------------- | ------------------- | --------- | ------------------------------- |
| Put back "Not legal advice." under the question card (removed 2026-12-17)                    | Not started         | assistant | WORK-ITEMS                      |
| Put back "How your details are used" on the start page (removed 2026-12-17)                  | Not started         | assistant | WORK-ITEMS                      |
| Email notice of a new contact message (needs Brevo)                                          | Not built           | assistant | T-020                           |
| Email notice that the law changed a saved report (needs Brevo, consent text, deploy trigger) | Not built           | assistant | T-051 "Left"                    |
| History of page edits (who changed the site pages and when)                                  | Not started         | assistant | owner's list, 2026-12-25        |
| Gemini billing and company details on the privacy page (the professor decides)               | After the demo      | user      | WORK-ITEMS                      |
| Lawyer questions Art 22 (fine tier), Art 54 (Art 111(3) date), Art 25(1) (name on a tool)    | Open, in lawyer pack | lawyer   | T-052 "Left for the lawyer pack", `docs/open-legal-questions.md` |
| 17 open legal questions (start dates, fines, roles, Art 50(1) and more)                      | Open                | lawyer    | `docs/open-legal-questions.md` (branch `claude/t-044-ai-lawyer-rounds-6876e1` adds 15 to 17) |
| PDF time limit: adr-001 says 5 s, measured 3.7 s alone (H3), test allows 8 s in parallel runs | Decided 2026-12-26: keep the 8 s test limit | user | T-053 Decisions |
| T-053: size mapping, checklist audience, session-only storage, Art 73 timings                | Defaults, to confirm | user     | T-053                           |
| T-053: templates are unreviewed drafts; lawyer review before release                         | Open                | lawyer    | T-053                           |
| T-047 O1 partner lawyer; O2 who sees a case; O3 file retention 90 days; O4 upload limits     | Defaults, to confirm | user     | T-047 table                     |
| T-047 O5 terms and privacy text; O11 is a reply "advice"; O12 who marks Delivered            | Needs a lawyer      | lawyer    | T-047 table                     |
| T-047 O6 files stored in the database; O8 no email to expert; O9 idle cases never expire; O10 no payment | Defaults, to confirm | user | T-047 table                |
| Attachment checker is a deny-list, not a real virus scanner (O7); no screen may say "safe"   | Known limit         | assistant | T-047 O7                        |
| EU object storage for files before real customers                                            | Not started         | assistant | T-047 O6                        |
| Neon migrations 0004 and 0005 run on deploy by the owner (0006 to 0008 on `all-features` not run)                                     | Published; owner runs on Neon | user      | T-046, T-051                    |
| Trusted address header set at deploy                                                         | Not set             | user      | T-009, T-012                    |
| Paid models not run; model cost not measured; Mistral needs an API plan                      | Not done            | user      | T-008, T-012, T-013             |
| Reference answers for test cases (expert)                                                    | Not done            | lawyer    | T-013                           |
| Report: group "can't tell yet" by the missing answer; expert page quote and per-rule choice  | Not started         | assistant | T-049 "Left"                    |
| Phone: "Download PDF" cut off on a 375 px report top bar                                     | Known, not fixed    | assistant | T-046 "Left"                    |
| Reviewer agents and negative control not run on T-044, T-045, T-044-2, T-049                 | Skipped by owner    | assistant | WORK-ITEMS                      |
| Stage B: about 20 test cases, 3 models, compare, pick one                                    | Not started         | user, lawyer | `PLAN.md`                    |
| Mike's 30-case hiring set (Phase 1)                                                          | Not started         | lawyer    | `PLAN.md`                       |
| Phase 1: real pilot firms, EU model routes with zero retention, EU hosting (AWS, Azure or GCP) | Not started       | user      | `PLAN.md`, D7, D12              |

## E. Ideas only (nothing decided or built)

Rows 1 to 18 are the gap table in `docs/research/launch-gap-analysis.md`.

| #   | Idea                                                          | Owner     | Source                      |
| --- | ------------------------------------------------------------- | --------- | --------------------------- |
| 1   | Vendor questionnaire, answered item by item (checklist built in T-053; reverse direction not) | assistant | gap row 1 |
| 2   | Template library for every to-do (18 drafts in T-053)         | assistant, lawyer | gap row 2           |
| 3   | Inventory of AI systems per account                           | assistant | gap row 3                   |
| 4   | "Also check" pointers to related regimes (GDPR DPIA, NIS2, DORA) | assistant, lawyer | gap row 4        |
| 5   | "Your answer was used for N rules" in the report              | assistant | gap row 5                   |
| 6   | Evidence tracker: attach a file or link, mark Done            | assistant | gap row 6                   |
| 7   | To-do owner, due date and notes                               | assistant | gap row 7                   |
| 8   | Team and roles, read-only access for a lawyer or auditor      | user      | gap row 8                   |
| 9   | Change monitoring (T-051 built; email alerts not)             | assistant | gap row 9                   |
| 10  | Expert on call (T-047 done on `all-features`, not published)                      | assistant | gap row 10                  |
| 11  | Review a document against your own standards, before/after redline | assistant | gap row 11             |
| 12  | Calendar export of the deadline timeline, reminders           | assistant | gap row 12                  |
| 13  | Sector pages, one per Annex III area                          | assistant, lawyer | gap row 13          |
| 14  | Shareable dated proof link (needs owner decision; no seal, badge or score) | user | gap row 14        |
| 15  | Numbers section: only measured facts, made by a script        | assistant | gap row 15                  |
| 16  | Usage overview per company                                    | assistant | gap row 16                  |
| 17  | API                                                           | assistant | gap row 17, Phase 1         |
| 18  | German and French UI (rules say English only for now)         | user      | gap row 18                  |
| 19  | "How it works" page, 8 steps                                  | assistant | `docs/brand/requirements.md` |
| 20  | Resources and blog: cards, filters, admin-edited, 5 first items with Mike | user, lawyer | `docs/brand/requirements.md` |
| 21  | "Get help" on a to-do (T-047 done on `all-features`, not published)               | assistant | `docs/brand/requirements.md` |
| 22  | Smarter reader: privacy page, terms, model card, vendor security page | assistant | gap analysis, engine item 4 |
| 23  | Reader for pages built in the browser (design note, measured 0 of 23 would change) | assistant | `docs/reader-headless-rendering.md` |
| 24  | Smarter questions: rank by how many open rules each settles   | assistant | gap analysis, engine item 3 |
| 25  | More rules with Mike: importer and distributor (Art 23, 24), sandboxes (Art 57 to 63), whistleblower (Art 87) | lawyer | gap analysis, engine item 2 |
| 26  | Own engine learning from expert corrections (Phase 2)         | user      | `PLAN.md`                   |
| 27  | Engine inside company networks, on their documents (Phase 3)  | user      | `PLAN.md`                   |
| 28  | EU-law tool at scale: research report (nothing built)         | user      | `docs/research/eu-law-model.md` |
| 29  | Brand: logo with one motion, character set, team photos, PDF and email look, social image | user | `docs/brand/requirements.md` |

## F. Waiting on the user

| What                                                                     | Item | Owner  | Source                           |
| ------------------------------------------------------------------------ | ---- | ------ | -------------------------------- |
| Publish PR 47 (accounts)                                                 |      | user   | PR 47                            |
| Publish PR 46 (home menu fix)                                            |      | user   | PR 46                            |
| Brevo account, API key and verified sender (mail stays in test mode)     | 8    | user   | T-046 "Left"                     |
| Name and design from the doctor (professor's domain; name parked)        | 9    | user   | `docs/brand/requirements.md`     |
| Privacy text: written in the rebrand session; a lawyer reviews it later | 10 | rebrand session | T-020, T-046 |
| Which missing rules the lawyer reviews before launch                     |      | user, lawyer | `docs/research/launch-gap-analysis.md` |
| Share links: keep "no share links" or allow a dated read-only link       |      | user   | gap row 14                       |
| Company accounts with several users: launch or later                     |      | user   | gap row 8                        |
| T-053 and T-047 defaults (see D)                                         |      | user   | T-053, T-047                     |
| PDF time limit: accept 5 s as met alone, raise the ADR, or trim the PDF  |      | user   | T-053                            |

## G. Notes

| Note                                                                                                                  | Source                         |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Product name Keel is live on main; the professor asked for another name; not agreed, parked on 2026-12-25            | `docs/brand/requirements.md`   |
| `docs/presentation/` and its chart data stay local (untracked) on purpose; not in git                                 | owner's rule                   |
| Ticket id clash: T-048 is the expert UI (merged); the law-change ticket was renamed T-051                             | WORK-ITEMS                     |
| Product docs still say "AI Act Guard" (repo and package name); the site shows Keel                                    | `PRODUCT.md`                   |

## Decisions recorded 2026-12-26

- The owner kept the live site on the old design (an Instant Rollback in Vercel, done on purpose). New deployments from `main` stay staged until the owner promotes one in Vercel after choosing the layout.
- PDF time limit: keep the 8 s test limit; the 5 s design limit is met when the PDF runs alone.
- Attachment checker (O7): accepted as a known deny-list limit; a real scanner is the follow-up, and no more patterns are added.
- The owner's name was replaced by "the owner" in 16 older docs.

- Item 10 (privacy text) is written in the rebrand session together with the new layout; the lawyer reviews it later with the other legal texts. It no longer waits on its own.

## Branches, 2026-12-26

- Two long-lived branches: `main` (the live site, old design) and `dev` (main plus everything ready but not published: expert help case, tools list, to-do tracker, law-change tracking fixes).
- All older ticket branches were merged and deleted on GitHub (58 branches) after checking each was contained in `dev`.
- `claude/t-044-ai-lawyer-rounds-6876e1` stays local only (sim-expert tool, open legal questions 15 to 17) until the lawyer reviews it.
- Before showing `dev` to anyone: run the additive migrations 0006 to 0008 on Neon, then promote.
