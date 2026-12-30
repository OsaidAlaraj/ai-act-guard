# What a lawyer has to check

One list of everything in the product that waits for a lawyer. **No lawyer has reviewed any of it.**
Not legal advice. Updated 2026-12-26.

Mark each row: **OK**, **Change** (say how) or **Cannot answer** (say why).
Detail for each row is in the file named beside it. Keep this list as the index; do not copy the
detail here.

## A. Open points of law

The product shows one reading and says a lawyer has to confirm it. Rows 1 to 14 are written out, with
the two readings, in [open-legal-questions.md](open-legal-questions.md). Rows 15 to 17 come from the
AI-lawyer stress test (a local model, not a lawyer), branch `claude/t-044-ai-lawyer-rounds-6876e1`.

| #   | Question                                                                                                                        | Result |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ------ |
| A1  | Start date of Arts 43, 47, 48, 49, 72, 73, 86                                                                                   |        |
| A2  | Fine ceiling for duties Art 99(3) to (5) does not list (includes Art 49(3))                                                     |        |
| A3  | Who must do the fundamental rights impact assessment (Art 27)                                                                   |        |
| A4  | Cut-off for tools already on the market, product route                                                                          |        |
| A5  | Systemic risk below 10^25 operations                                                                                            |        |
| A6  | Art 6(3) exceptions and biometrics                                                                                              |        |
| A7  | Registration of Annex III point 2 systems at national level                                                                     |        |
| A8  | Annex I Section A and Section B                                                                                                 |        |
| A9  | A tool in Annex III that is also a regulated product                                                                            |        |
| A10 | How narrowly to read the Art 2 exclusions                                                                                       |        |
| A11 | Open-source tools and AI literacy (Art 4)                                                                                       |        |
| A12 | "Safety component": can the customer judge it?                                                                                  |        |
| A13 | Small mid-cap fines and Art 101                                                                                                 |        |
| A14 | Serious incident, Art 3(49)(b), and the two-day report                                                                          |        |
| A15 | Military exclusion and general-purpose AI models                                                                                |        |
| A16 | Importers, distributors and other roles: is the question about them enough? (A role question was added after this was written.) |        |
| A17 | Art 50(1): the "obvious" exception for public tools and the law-enforcement carve-out                                           |        |

## B. Smaller legal points left by earlier work

| #   | Point                                                                                                                                             | Where                  | Result |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------ |
| B1  | Art 22 (authorised representative) is shown in the EUR 15 million fine tier, although Art 16 does not list it                                     | T-052                  |        |
| B2  | Art 54 and the Art 111(3) date for models already on the market                                                                                   | T-052                  |        |
| B3  | A deployer that imports a tool and puts its name on it gets both Art 25(1) and Art 23                                                             | T-052                  |        |
| B4  | Art 49(3) date note                                                                                                                               | T-055 (research fixes) |        |
| B5  | Wording of the serious-incident steps (the knowledge base has no Art 3(49))                                                                       | T-053, T-055           |        |
| B6  | Should a contradiction about a high-risk fact go to an expert?                                                                                    | T-055                  |        |
| B7  | Readings changed from the legal research: safety component (Art 3(14)), acting for a public body, emotion and biometric answers now "cannot tell" | T-055                  |        |

## C. Text the product shows

| #   | Text                                                                                                                                                                         | Where                                | Result |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------ |
| C1  | Privacy page: whole draft, including company details, legal basis per purpose and how long data is kept, and the names, countries and safeguard for transfers outside the EU | `apps/web/src/site/defaults.ts`      |        |
| C2  | Terms page: whole draft                                                                                                                                                      | `apps/web/src/site/defaults.ts`      |        |
| C3  | "Not legal advice" and "How your details are used" notices                                                                                                                   | T-054 (notices)                      |        |
| C4  | Pricing: may Brightline sell paid talks with a lawyer, and under what terms?                                                                                                 | `apps/web/src/site/defaults.ts`      |        |
| C5  | Help request terms and privacy paragraph (draft)                                                                                                                             | `apps/web/src/lib/help.ts`, T-047 O5 |        |
| C6  | Is an expert's reply "advice"? Duties, confidentiality, insurance                                                                                                            | T-047 O11                            |        |
| C7  | What "Delivered" may mean on a to-do a lawyer must check, and who may mark it                                                                                                | T-047 O12                            |        |
| C8  | Conflict check, who the customer contracts with, referral fees. Earlier research says the help flow needs changes here                                                       | T-047                                |        |
| C9  | AI provider terms for users in the EEA (paid tier) and what the privacy page says about them                                                                                 | WORK-ITEMS                           |        |

## D. Rules and guidance (professional check of the content)

| #   | What                                                                             | Where                                          | Result |
| --- | -------------------------------------------------------------------------------- | ---------------------------------------------- | ------ |
| D1  | 22 invented cases: agree or disagree with each rule, reason, date and citation   | [lawyer-review-pack.md](lawyer-review-pack.md) |        |
| D2  | Next steps written for each to-do                                                | `packages/engine/src/guidance.ts`, T-007       |        |
| D3  | 18 document templates                                                            | `packages/engine/src/templates.ts`             |        |
| D4  | Vendor questions                                                                 | `packages/engine/src/vendor-checklist.ts`      |        |
| D5  | The rules that send a case to an expert or a lawyer (rulebook sign-off)          | `packages/engine/src/escalation.ts`            |        |
| D6  | Art 73 time limits as shown, and the size label (small, medium, large) on to-dos | T-053                                          |        |

## E. Features built on 2026-12-26

| #   | Feature and wording to check                                                                                                                                                                                                                                                                                                                  | Status | Result |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------ |
| E1  | "Changes the verdict of N rules." and its explanation: verdicts only (including to "Can't tell yet"); an answer with 0 can still change a date, a fine or a reason.                                                                                                                                                                           | Built  |        |
| E2  | Open rules grouped by the missing answer, headed "Questions that could settle some of these" and "The others need a lawyer or more facts; see each rule's reason."                                                                                                                                                                            | Built  |        |
| E3  | Calendar file: title "EU AI Act date: {tool name}", "Indicative assessment, not legal advice. AI-generated.", the report's own timeline lines, "Dates can change; check your report again." and the legal content version. Disputed dates say "a lawyer has to confirm this date; read literally it is 2 August 2026".                        | Built  |        |
| E4  | "If your tool is high-risk and you are its deployer, then once Article 26 applies to you, you must use the information the provider gives under Article 13 for any data protection impact assessment you have to carry out under Article 35 of the GDPR or, where it applies instead, Article 27 of Directive (EU) 2016/680 (Article 26(9))." | Built  |        |
| E5  | Email to the owner when a contact message arrives: "A new message arrived through the contact form. Read it in the console:" plus "At most one of these emails is sent an hour, so more messages may be waiting." Not customer-facing                                                                                                         | Built  |        |
| E6  | Opt-in box: "Email me when a change in Brightline's legal content touches one of my saved reports." and "We use your email address for this notice only if you tick the box. You can turn it off here or with the link in any notice."                                                                                                        | Built  |        |
| E7  | Law-change email: subject "A change in Brightline's legal content touches a saved report"; body says how many saved reports are touched, links to the account and to turn the notices off, ends "Brightline gives an indicative assessment, not legal advice."                                                                                | Built  |        |
| E8  | Privacy page section "Email notices about changes" and the changed lines under "What we keep" and "Who receives it". Is consent the right basis, and is the wording specific enough?                                                                                                                                                          | Built  |        |
| E9  | What we keep about consent: turning notices off clears the date and wording version, so no history of consents is kept; the turn-off code (stored unhashed) and the record of changes told or shown stay until the account is deleted.                                                                                                        | Built  |        |
| E10 | Page edit history keeps staff email addresses with no time limit, and "How long we keep it" does not mention it                                                                                                                                                                                                                               | Built  |        |

## F. Not built: needs a lawyer first

| #   | What                                                                                   | Why it is not built                                                                                                                                                                           | Result |
| --- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| F1  | "Also check" pointers to NIS2, DORA, the Cyber Resilience Act or product liability law | The knowledge base holds only the AI Act, so there is nothing to cite. The report already names data protection, product safety, consumer and worker rules as the AI Act itself mentions them |        |
| F2  | A page per high-risk area (hiring, education and so on)                                | New public legal statements                                                                                                                                                                   |        |
| F3  | Resources and blog articles                                                            | New public legal statements                                                                                                                                                                   |        |
| F4  | Reference answers for about 20 test cases, so accuracy can be measured                 | Only a lawyer can write the right answers. No accuracy may be claimed before this                                                                                                             |        |
