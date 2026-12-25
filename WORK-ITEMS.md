# Work items

Open work only. The master list of everything (done, waiting, not done, ideas) is `ROADMAP.md`; this file holds tickets only. Updated 2026-12-25. Rows marked "merged" are on main but still need the owner's review. When a ticket closes, fill its Outcome and remove its row in the same PR — the
ticket file is the record. Status vocabulary: `Not started` · `In progress` ·
`Code complete — pending user review` · `Done` (merged to main, owner-run steps may remain) · `Needs review` · `Blocked on <reason>` ·
`Deferred <justification>` · `Abandoned <date>`. Type: `Small change` · `Component` · `Bug` ·
`Phase audit`.

| ID  | Title | Type | Status | Phase | Ticket |
| --- | ----- | ---- | ------ | ----- | ------ |
| T-007 | Full question track and report | Component | Needs review | A | [T-007](tickets/T-007-full-track-report.md): next steps need a lawyer's sign-off |
| T-008 | Document upload and test runner | Component | Needs review | A | [T-008](tickets/T-008-uploads-and-runner.md): paid models not run |
| T-009 | Database and expert dashboard | Component | Needs review | A | [T-009](tickets/T-009-expert-dashboard.md): Neon not wired; set the trusted address header at deploy |
| T-011 | Redesign of the customer screens | Component | Needs review | A | [T-011](tickets/T-011-redesign.md) |
| T-012 | Finish the customer side | Component | Needs review | A | [T-012](tickets/T-012-customer-side.md): model cost not measured; set the trusted address header at deploy; planted text in unknown wording can still cause a suggestion |
| T-013 | Testing side: Azure, case runner, expert test cases | Component | Needs review | A | [T-013](tickets/T-013-testing-side.md): Mistral needs an API plan; reference answers need an expert |
| T-016 | Run on Neon when DATABASE_URL is set | Small change | Needs review | A | [T-016](tickets/T-016-neon-wiring.md): Neon not driven until the project exists |
| T-015 | PDF report in the site's style, with a request limit | Small change | Needs review | A | [T-015](tickets/T-015-pdf-report.md) |
| T-017 | Expert console: menu, overview, cases, team and system | Component | Needs review | A | [T-017](tickets/T-017-expert-console.md) |
| T-018 | Log of every finished assessment, with dashboard and downloads | Component | Needs review | A | [T-018](tickets/T-018-assessment-log.md): merge T-017 first |
| T-020 | Public website the admin controls: front page, privacy, contact inbox, sample PDF, people | Component | Needs review | A | [T-020](tickets/T-020-website.md): privacy text is a draft for the lawyer; contact address is a placeholder; email notice of new messages is not built |
| T-021 | Gemini as a free model provider | Component | Needs review | A | [T-021](tickets/T-021-gemini-provider.md): not yet run against the real Gemini API |
| T-026 | A smarter website reader, scored on 12 cases | Component | Needs review | A | [T-026](tickets/T-026-reader.md): 28 right, 0 wrong, 4 missed (was 11 / 1 / 12) |
| T-044 | Keel UI redesign 1: tokens, glass shell, flat buttons, verdict disc, tally | Component | Needs review | design | [T-044](tickets/T-044-ui-shared-parts.md): Phase 6 reviewers and negative control not run |
| T-045 | Keel UI redesign 4: home page and scroll story | Component | Needs review | design | [T-045](tickets/T-045-ui-home.md): no reviewer agents or extra tests by the owner's choice |
| T-044-2 | Keel UI redesign 2: report screen on real engine output, evidence block B, gloss | Component | Needs review | design | [T-044-2](tickets/T-044-2-report.md): stacked on T-044; reviewers and negative control not run |
| T-048 | Keel UI redesign 5: expert sign-in, desk and case page | Component | Needs review | design | [T-048](tickets/T-048-ui-expert.md): no company send exists, so the consequence line says nothing is sent |
| T-049 | Keel UI redesign: merge the branches, critique, fix and polish every page | Component | Needs review | design | [T-049](tickets/T-049-ui-finish.md): merges PRs #41 to #44; reviewers and negative control not run |
| T-046 | Customer accounts and saved-reports dashboard | Component | Done | A | PR 47, branch `t-046-accounts`; ticket file lives on that branch; needs a Brevo key, sender and the owner's Publish; merged in [PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48) |
| T-047 | Get help on a to-do: help case between customer and lawyer | Component | In progress | A | branch `claude/t-047-help-case-f3013e` (ticket there): defaults O1 to O12 need the owner; rebase after PR 47 |
| T-050 | Home page: menu wrapping, and sample windows limited to what a report shows | Bug | Done | design | [T-050](tickets/T-050-ui-home-menu-story.md): no reviewer agents by the owner's choice; merged in [PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48) |
| T-051 | Track: tell a customer which saved reports the law has changed | Component | Done | A | branch `claude/t-048-track-law-changes-aae02d` (ticket there), stacked on PR 47; email notice left; merged in [PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48) |
| T-052 | Engine gaps: five new rules, 39 provisions, derived coverage test, question order | Component | Done | B | [T-052](tickets/T-052-engine-gaps.md): branch claude/engine-gaps-d2f836; no PR until the owner says Publish; merged in [PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48) |
| T-053 | Fix guidance, indicative size, templates and vendor checklist for every to-do | Component | Done | B | [T-053](tickets/T-053-fix-guidance.md): branch claude/t-053-fix-guidance-3519ff, on top of T-052; no PR until the owner says Publish; merged in [PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48) |
| — | After the demo (review of 2026-12-17): G3 Gemini billing and company details on the privacy page (the professor decides) | Small change | Not started | after A | none yet |
| — | Put back, in a new design: "Not legal advice." under the question card, and "How your details are used" on the start page (both removed 2026-12-17) | Small change | Not started | A | none yet |
| T-046 | Customer accounts and saved-reports dashboard | Component | Done | A | [T-046](tickets/T-046-customer-accounts.md); merged in [PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48) |
| T-051 | Track: tell a customer which saved reports the law has changed | Component | Done | A | [T-051](tickets/T-051-track-law-changes.md): stacked on T-046 (PR 47); the brief's "T-048"; merged in [PR 48](https://github.com/OsaidAlaraj/ai-act-guard/pull/48) |
| T-054 | Company tools list (inventory) under an account | Component | Code complete — pending user review | A | [T-054](tickets/T-054-tools-inventory.md): migration 0005 to reconcile with the to-do tracker at merge; never run on Neon |
| T-055 | To-do tracker for a saved report: owner, due date, status, note per to-do | Component | In progress | A | [T-055](tickets/T-055-todo-tracker.md): stacked on T-046; migration 0005 numbering to reconcile at merge |
