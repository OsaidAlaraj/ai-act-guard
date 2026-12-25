# Work items

Open work only. When a ticket closes, fill its Outcome and remove its row in the same PR — the
ticket file is the record. Status vocabulary: `Not started` · `In progress` ·
`Code complete — pending user review` · `Needs review` · `Blocked on <reason>` ·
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
| T-052 | Engine gaps: five new rules, 39 provisions, derived coverage test, question order | Component | In progress | B | [T-052](tickets/T-052-engine-gaps.md): branch claude/engine-gaps-d2f836; no PR until the owner says Publish |
| T-053 | Fix guidance, indicative size, templates and vendor checklist for every to-do | Component | In progress | B | [T-053](tickets/T-053-fix-guidance.md): branch claude/t-053-fix-guidance-3519ff, on top of T-052; no PR until the owner says Publish |
| — | After the demo (review of 2026-12-17): G3 Gemini billing and company details on the privacy page (the professor decides) | Small change | Not started | after A | none yet |
| — | Put back, in a new design: "Not legal advice." under the question card, and "How your details are used" on the start page (both removed 2026-12-17) | Small change | Not started | A | none yet |
