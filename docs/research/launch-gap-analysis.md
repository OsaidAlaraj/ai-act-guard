# Launch gap analysis: what we forgot, what makes the engine bigger

Date 2026-12-25. Goal set by the owner: cover and cut as much of the way as possible by this launch,
technically (the report is complete, the engine is smarter and bigger) and in design (tool, report
and page patterns). Method: read the text of six sites the owner loves (osano.com, scrut.io,
ketch.com, oneleet.com, harvey.ai, spellbook.com) plus the owner's earlier picks (Trustible, Vanta,
Drel), and scrolled Harvey, Spellbook, Oneleet, Osano and Scrut to see their product screens.
Limits: marketing pages show what a vendor says, not how the product behaves; Ketch was seen only
under a cookie banner; these are different businesses (privacy, security, contracts), so the table
maps ideas, it does not copy features.

## What we have today (from the repo)

- Question flow and report with the D5 sections (persona, role, verdicts, what would change this,
  rules, timeline, what is missing, next steps, vendor questions, reasoning memo, small print).
- Rules in the full track: scope, prohibited practices, Art 4, Art 6 (2, 3, 4), Art 9 to 18, 20, 25,
  26, 27, 43, 49, 50, 53, 55, 72, 73, 86 (command: `grep -n "FullRuleId" packages/engine/src/full/rules.ts`).
  Knowledge base: 90 provision ids (command: `grep -ohE 'id: "[^"]+"' packages/engine/src/knowledge/aia-2026-11*.ts | sort -u | wc -l`).
- Provision in the knowledge base that no code cites: AIA-Art85 (right to lodge a complaint)
  (command: `grep -rc "AIA-Art85" packages/engine/src apps/web/src`, 0 hits outside the definition).
- Accounts and saved reports (PR 47), expert queue and cases, document upload and checker, PDF,
  expert console, site content editor. In progress: law-change tracking (T-051).

## What the six sites do that we do not (yet)

| #   | Capability                                   | Seen at                                                                                | What it means for Keel                                                                                                                                                                                                         | Where it lands                                                                 |
| --- | -------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| 1   | Vendor questionnaire with an answer per item | Osano vendor assessments, Scrut questionnaire templates, Oneleet questionnaire answers | One checklist per rule for the vendor of a tool, each item answered Full / Partial / None by the customer (their own answer, not a score). Also the reverse: draft answers to a customer's questionnaire from the saved report | Report: extend D5 item 9. Engine: questions derived from each rule's provision |
| 2   | Template library                             | Scrut policy templates and trainings, Oneleet policies                                 | One template per to-do: AI notice text (Art 50), AI literacy training plan (Art 4), human oversight procedure (Art 14, 26), incident log (Art 73), vendor email. Derived from the to-do list so none ships without one         | Report to-do detail and the Resources section. Lawyer review before release    |
| 3   | Inventory of AI systems                      | Ketch AI Governance, Osano data map, Trustible inventory                               | One account holds many tools, each with its latest verdict, so a company sees its whole list                                                                                                                                   | Account dashboard (builds on PR 47)                                            |
| 4   | Assessments beyond the Act                   | Osano DPIA and RoPA templates                                                          | "Also check" pointers to related regimes (GDPR data protection impact assessment, NIS2, DORA) flagged as pointers only, with no verdict, until the knowledge base covers them                                                  | Report, "related rules" block                                                  |
| 5   | One answer, many frameworks                  | Scrut unified control framework                                                        | We already feed one set of answers to many rules. Make it visible: "your answer to X was used for N rules"                                                                                                                     | Report, how we reached this                                                    |
| 6   | Evidence tracker                             | Oneleet and Scrut evidence, Harvey vault                                               | Per to-do: attach a file or link and mark Done (customer's own status). No percentage                                                                                                                                          | Dashboard and report                                                           |
| 7   | Tasks with owner, due date, comments         | Scrut workflows                                                                        | Each to-do gets owner, due date, note. Today D5 item 8 names who and by when as text only                                                                                                                                      | Dashboard                                                                      |
| 8   | Team and roles                               | Scrut RBAC, Harvey spaces                                                              | More than one user per company, read-only access for a lawyer or auditor                                                                                                                                                       | Later: needs company accounts, not just customers                              |
| 9   | Change monitoring and alerts                 | Osano vendor alerts, Scrut always-on, Oneleet monitoring                               | In progress as T-051; email later (needs Brevo and consent wording)                                                                                                                                                            | T-051                                                                          |
| 10  | Expert on call                               | Oneleet vCISO, Spellbook expert lawyers, Harvey                                        | The help request and case between customer and lawyer (owner decided, not built)                                                                                                                                               | T-047                                                                          |
| 11  | Review against your own standards            | Spellbook playbook, Harvey contract intelligence                                       | Company stores its own policies; the checker reads an uploaded document against the rule it should satisfy and shows a before/after redline                                                                                    | Document checker exists (T-008); redline view is new                           |
| 12  | Calendar and reminders                       | Scrut alerts                                                                           | Export the deadline timeline as a calendar file; reminder before each date                                                                                                                                                     | Small, high value                                                              |
| 13  | Sector pages                                 | Spellbook industry cards                                                               | One page per Annex III area (hiring, credit, education, health…) driven from the knowledge base                                                                                                                                | Resources / SEO                                                                |
| 14  | Shareable proof                              | Oneleet trust center, Harvey security block                                            | A dated, read-only report link with the disclaimer. No seal, no badge, no score. The prototype rules say no share links, so this needs the owner's decision                                                                    | Deferred                                                                       |
| 15  | Numbers section                              | Spellbook, Harvey, Oneleet                                                             | Only measured facts: rules checked, provisions in the knowledge base, median questions per check. Generated by a script                                                                                                        | Home page                                                                      |
| 16  | Usage overview                               | Harvey command center                                                                  | Per company: tools checked, open to-dos                                                                                                                                                                                        | Dashboard                                                                      |
| 17  | API                                          | Scrut API                                                                              | Later                                                                                                                                                                                                                          | Phase 1                                                                        |
| 18  | Languages                                    | Osano 50 countries                                                                     | German and French UI for EU firms; rules say English only for now                                                                                                                                                              | Later                                                                          |

## Engine: how it gets bigger and smarter

1. **Cite what the knowledge base holds.** AIA-Art85 is in the base and never cited; check the rest
   with a coverage test that derives its domain from the knowledge base (rule:
   `.claude/rules/coverage-derives-its-domain.md`): every provision is either cited by a rule or on
   a reasoned exclusion list.
2. **Add rules for obligations with no rule of their own.** Candidates, from the Act as I recall it
   and to verify against the base before any work: Art 19 (logs kept), 21 (cooperation with
   authorities), 22 and 54 (authorised representative), 47 and 48 (declaration, marking; output
   wording must avoid the banned terms), 51 and 52 (general-purpose model with systemic risk),
   111 (transition). Not in the base, so they need new knowledge-base entries first: importer and
   distributor duties (Art 23, 24), sandboxes and real-world testing (Art 57 to 63), whistleblower
   (Art 87). Mike confirms each one before it becomes a rule.
3. **Smarter questions.** Ask only what flips a verdict: rank the next question by how many open
   rules it would settle (the engine already knows each rule's missing facts). Measure before and
   after on the 11 scenarios.
4. **Smarter reading.** The reader already shows each found fact with its quote; add document
   types the owner's customers actually hold (privacy page, terms, model card, vendor security
   page) and mark which rule each helps.
5. **Explain a flip.** For each verdict, show the single answer that would change it (D5 item 4),
   and when law content changes, the provision text before and after (T-051).
6. **Stability.** Same facts, same answer; a regression run over all scenarios on every change to
   the knowledge base (adr-002 gates).

## Design patterns to carry over (tool, report, pages)

- Product shown as a white card with a thin border floating on a tinted or dark band (Harvey,
  Spellbook, Osano).
- Short two-line headline, first words strong, rest in a softer tone (Spellbook, Oneleet, Harvey).
- Step-by-step "how it works" with a small product picture per step (Oneleet, Drel).
- Before/after redline for a fix: struck-through text and added text, with words and icons as well
  as colour (Spellbook).
- Comparison table, "us vs the usual way" (Oneleet), written without naming a competitor.
- One accent colour; everything else white, off-white or near-black.
- Big numbers in a row with a one-line caption (Spellbook, Harvey), measured facts only.
- Team and expert photos near the call to action (Spellbook, Oneleet "a person, not a chatbot").

Not carried over, by rule: ISO, SOC, GDPR badge rows (Spellbook, Harvey, Oneleet, Scrut), customer
logo walls, customer counts and quotes we do not have, "Critical" risk tags, readiness percentages.

## Suggested order for this launch

1. Fix guidance and size estimate per to-do, with templates (rows 1, 2, 7).
2. Vendor checklist per rule (row 1).
3. Cite every knowledge-base provision, add the missing rules with Mike (engine 1 and 2).
4. Dashboard: inventory, owner and due date, evidence (rows 3, 6, 7).
5. Help request and case (row 10), law-change tracking (row 9, in progress).
6. Resources section and the how-it-works page (rows 13, 15).
7. Calendar export (row 12).

## Open decisions for the owner

- Share links (row 14): keep "no share links" for launch, or allow a dated read-only link.
- Company accounts with several users (row 8): launch or later.
- Which of the missing rules Mike will review before launch.
