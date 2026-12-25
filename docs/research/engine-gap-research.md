# Engine gap research: every operative provision against the knowledge base

Date 2026-12-25 · Branch `claude/engine-gaps-d2f836` · Ticket T-052 · Evidence tag for every claim below: `novel — validated via` the official text named in the next section, or `novel — driven via` the command shown.

Not legal advice. This file reads public official text; no lawyer has reviewed it (the owner decided a lawyer is not needed for this phase). Every statement of law below is a reading of the official text linked in the row, never memory.

## Sources used (primary only)

| Source | What it is | How it was read |
| --- | --- | --- |
| [Consolidated Regulation (EU) 2024/1689, version of 27 July 2026](https://publications.europa.eu/resource/celex/02024R1689-20260727) | The AI Act with Regulation (EU) 2026/1744 already applied (Publications Office copy; EUR-Lex returned an empty challenge page to an automated client, so the Cellar copy of the same text was used) | Downloaded as XHTML, converted to text, split by article; row anchors (`#art_85`, `#anx_IV`) are the document's own element ids |
| [Regulation (EU) 2026/1744, the 2026 Digital Omnibus amendment](https://publications.europa.eu/resource/celex/32026R1744) | The amending act: Art 1(1) to (43) | Read in full, operative part and recitals; used to confirm which articles it changed |
| [Regulation (EU) 2024/1689, original text](https://publications.europa.eu/resource/celex/32024R1689) | The recitals (the consolidated copy carries none) | Recitals 82, 83, 117, 138 to 143, 170, 172 read |
| AI Office and Commission guidelines already in the base | `EC-GPP-2025`, `EC-GAISD-2025`, `EC-GGPAI-2025`, `EC-GHRD-2026`, `EC-G50-2026`, `EC-AILQA-2026` | Not re-read here; unchanged |

Check that the base is still verbatim: every one of the 93 existing binding entries was compared sentence by sentence with the consolidated text (script run in this session): all match except harmless layout (a space before a full stop in Art 26, headings in Annexes I, III and VIII).

## What the owner's first check got right, and one number that was off

Commands (run from the repository root; output pasted):

```
$ grep -rn "AIA-Art85" packages apps
packages/engine/src/knowledge/aia-2026-11-coverage.ts:90:    id: "AIA-Art85",
```

Art 85 is confirmed in the base and cited by nothing. That grep alone proves little, because several rules build ids in a template (`AIA-Art${n}`), so a second instrument was run: every rule's `provisionIds` plus every `citations` value produced by running all 11 `FULL_SCENARIOS` and 400 fixed-seed random answer sets through `evaluateFullRules`. It was first watched to produce a positive on a known-cited id (`AIA-Art22` → rule Art16). Result:

```
kb 93 never cited at runtime or in FULL_RULES: 8 AIA-Art3-4 AIA-Art85 AIA-Art3-35 AIA-Art3-41 AIA-Art3-64 AIA-Art3-66 AIA-Art3-68 AIA-AnnexI
```

- The base holds **93** unique ids, not 90 (`grep -ohE 'id: "[^"]+"' packages/engine/src/knowledge/aia-2026-11*.ts | sort -u | wc -l` → 93).
- Art 19, 21, 22, 47, 48, 51, 52, 54, 111-2, 111-3, 111-4 are cited (one non-test, non-base source line each), as the owner's assistant found.
- **Eight** ids are cited by no rule: Art 85 plus seven the first check did not name: 3(4) 'deployer', 3(35), 3(41), 3(64), 3(66), 3(68) and Annex I (Annex I is cited only on one rare run-time path, so a normal run never shows it).

## The table

One row per provision or group. "In the base before?" and "Cited by a rule before?" are tool output (the instrument above), not recollection; the other columns come from the linked article. Dates follow Art 113 as amended by Reg. 2026/1744: Chapters I and II from 2 Feb 2025 (Art 5(1)(ba), (bb), (1a), (1b) from 2 Dec 2026); Chapter III Section 4, Chapter V, Chapter VII, Chapter XII and Art 78 from 2 Aug 2025 (Art 101 excepted); Chapter III Sections 1 to 3 from 2 Dec 2027 for Annex III systems and 2 Aug 2028 for Annex I systems; Arts 102 to 110 from 27 Jul 2026; everything else from 2 Aug 2026.

| Provision (source link) | What it says | Binds | Applies from (after Reg. 2026/1744) | Binding or guidance | In the base before? | Cited by a rule before? | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [Art 2](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_2) | Scope; exclusions (military, research, pre-release, personal, open source); Art 2(13) delegated act for Annex I systems | all operators | 2 Feb 2025 | binding | yes (1) | 2-scope, 5-1-a, 5-1-b, 5-1-ba, +39 | ALREADY: rule 2-scope and every `leftOut` reason |
| [Art 3(1)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'AI system' | all operators | 2 Feb 2025 | binding | yes (1) | 2-scope, 50-1, Art4 | ALREADY |
| [Art 3(3)/(4)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'provider', 'deployer' | all operators | 2 Feb 2025 | binding | yes (2) | 1 of 2; 25-4 | CITE: 3(4) inside Art26 rule (was never cited) |
| [Art 3(5)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'authorised representative' | authorised representative / provider | 2 Feb 2025 | binding | no | n/a | ADD to KB; cite inside Art22 and Art54 rules |
| [Art 3(6)/(7)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'importer', 'distributor' | importer / distributor | 2 Feb 2025 | binding | no | n/a | ADD to KB; cite inside Art23, Art24 rules |
| [Art 3(9)/(10)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'placing on the market', 'making available on the market' | importer / distributor | 2 Feb 2025 | binding | no | n/a | ADD to KB; cite inside Art23, Art24 rules |
| [Art 3(12), (23), (52)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'intended purpose', 'substantial modification', 'profiling' | provider | 2 Feb 2025 | binding | yes (3) | 25-1, 6-3 | ALREADY |
| [Art 3(14a)/(14b)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'SME', 'SMC' (added by Reg. 2026/1744) | provider | 2 Feb 2025 | binding | yes (2) | Art11 | ALREADY |
| [Art 3(35), (41)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'biometric identification', 'remote biometric identification system' | provider / deployer | 2 Feb 2025 | binding | yes (2) | **no rule cites it** | CITE: inside rules 5-1-h and 5-1-g (were never cited) |
| [Art 3(39), (40), (60)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'emotion recognition', 'biometric categorisation', 'deep fake' | deployer | 2 Feb 2025 | binding | yes (3) | 50-3, 50-4a | ALREADY (rules 50-3, 50-4a) |
| [Art 3(63), (65)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'general-purpose AI model', 'systemic risk' | GPAI model provider | 2 Feb 2025 | binding | yes (2) | Art53, Art55 | ALREADY |
| [Art 3(64), (66), (68)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | 'high-impact capabilities', 'general-purpose AI system', 'downstream provider' | GPAI model provider | 2 Feb 2025 | binding | yes (3) | **no rule cites it** | CITE: 64 inside Art55 rule; 66 and 68 inside Art53 rule (were never cited) |
| [Art 3, other points](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_3) | Other definitions (operator, putting into service, etc.) | all operators | 2 Feb 2025 | binding | no | n/a | EXCLUDE: a definition enters the base only where a rule's wording turns on it |
| [Art 4](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_4) | AI literacy (replaced by Reg. 2026/1744 Art 1(5)) | provider / deployer | 2 Feb 2025 | binding | yes (1) | Art4 | ALREADY (rule Art4) |
| [Art 4a](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_4a) | Special-category personal data may be processed for bias detection, under conditions (added by Reg. 2026/1744) | provider / deployer | 27 Jul 2026 (the date of the consolidated text; Reg. 2026/1744 gives it no separate date) | binding | no | n/a | ADD to KB; cite inside Art10 rule |
| [Art 5(1)(a)-(h)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_5) | Prohibited practices | all operators | 2 Feb 2025 ((ba),(bb): 2 Dec 2026) | binding | yes (10) | 5-1-a, 5-1-b, 5-1-ba, 5-1-bb, +6 | ALREADY (rules 5-1-a to 5-1-h) |
| [Art 5(1a), (1b)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_5) | Conditions for the new bans on intimate or child abuse material | all operators | 2 Dec 2026 | binding | no | n/a | ADD to KB; cite inside rules 5-1-ba, 5-1-bb |
| [Art 5(2)-(8)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_5) | Law-enforcement authorisation regime for real-time remote biometric identification | authorities only | 2 Feb 2025 | binding | no | n/a | EXCLUDE: authorities only; the prohibition itself (5-1-h) is covered |
| [Art 6(1), (2), (3), (4)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_6) | High-risk classification; exception; documentation | provider | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (4) | 6-2, 25-1, Art9, Art10, +20 | ALREADY |
| [Art 6(1a)-(1c)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_6) | What is not a safety component; products needing outside check only for other risks (added by Reg. 2026/1744) | provider | 2 Aug 2028 (Annex I) | binding | no | n/a | ADD to KB; cite inside rule 6-2 on the product route |
| [Art 6(5)-(7), Art 7](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_6) | Commission guidelines and delegated acts that can change Annex III | authorities only | 6(5): 2 Aug 2026 (excepted from the delay in Art 113(c)) | binding | no | n/a | EXCLUDE: addressed to the Commission; a change reaches us through law-change tracking (T-051), not a rule |
| [Art 8](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_8) | High-risk systems comply with Section 2; integrate with product law | provider | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | no | n/a | ADD to KB; cite inside rules Art9 to Art15 |
| [Art 9-15](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_9) | Risk management, data, documentation, logs, transparency, oversight, accuracy | provider | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (7) | Art9, Art10, Art11, Art12, +3 | ALREADY (rules Art9 to Art15) |
| [Art 16](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_16) | Provider duties | provider | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (1) | Art16 | ALREADY |
| [Art 17, 18, 19, 20, 21](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_17) | Quality system, keeping documents, logs, corrective action, cooperation | provider | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (5) | Art17, Art18, Art20 | ALREADY (Art19 inside Art18 rule; Art21 inside Art20 rule) |
| [Art 22](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_22) | Provider outside the EU appoints an authorised representative by written mandate | provider (third country) | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (1) | Art16 | ADD RULE `Art22` (own rule, fact: where the provider is established). Today only prose inside the Art16 rule |
| [Art 23](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_23) | Importer: verify conformity before placing on the market; keep documents 10 years; cooperate | importer | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | no | n/a | ADD RULE `Art23` + KB entry |
| [Art 24](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_24) | Distributor: verify marking, declaration and instructions; corrective action; cooperate | distributor | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | no | n/a | ADD RULE `Art24` + KB entry |
| [Art 25](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_25) | Becoming a provider; supplier agreements | provider / deployer / importer / distributor | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (1) | 25-1, 25-4 | ALREADY (25-1, 25-4). 25(2) duty of the initial provider is left (see 'What is left') |
| [Art 26](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_26) | Deployer duties | deployer | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (1) | Art26 | ALREADY |
| [Art 27](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_27) | Fundamental-rights impact assessment (amended by Reg. 2026/1744) | deployer | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (1) | Art27 | ALREADY |
| [Art 28-39](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_28) | Notifying authorities and notified bodies (Art 28 to 30 amended by Reg. 2026/1744) | notifying authorities, notified bodies | 2 Aug 2025 | binding | no | n/a | EXCLUDE: bind authorities and assessment bodies, not the businesses we serve; Art 31 (requirements for notified bodies) likewise |
| [Art 40](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_40) | Harmonised standards give a presumption of conformity | provider | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rules Art43 and Art15 |
| [Art 41](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_41) | Common specifications | provider | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rule Art43 |
| [Art 42](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_42) | Presumption for data setting (42(1)) and cybersecurity schemes (42(2),(3)) | provider | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rules Art10 and Art15 |
| [Art 43](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_43) | Assessment procedure | provider | 2 Aug 2026 on its face; 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) for the systems it covers | binding | yes (1) | Art43 | ALREADY (date note exists: DATE_TO_CONFIRM) |
| [Art 44, 45](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_44) | Certificates; notified bodies' information duties | notified bodies | 2 Aug 2026 | binding | no | n/a | EXCLUDE: notified bodies' duties |
| [Art 46](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_46) | Authority may allow a system without the procedure | authorities only | 2 Aug 2026 | binding | no | n/a | EXCLUDE: an authority's power, not a duty |
| [Art 47, 48](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_47) | Written declaration and marking the Act requires | provider | 2 Aug 2026 on its face; 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (2) | Art43 | ALREADY (cited inside Art43 rule). Wording: 'written declaration the Act requires', 'marking the Act requires' |
| [Art 49](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_49) | Registration in the EU database | provider / deployer (public) | 2 Aug 2026 on its face; 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (1) | 6-4, 49-1, 49-3 | ALREADY (49-1, 49-3, 6-4) |
| [Art 50(1)-(5), (7)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_50) | Transparency | provider / deployer | 2 Aug 2026 | binding | yes (6) | 50-1, 50-2, 50-3, 50-4a, +1 | ALREADY |
| [Art 50(6)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_50) | Art 50 does not affect Chapter III or other transparency law | all operators | 2 Aug 2026 | binding | no | n/a | EXCLUDE: a savings clause, no duty (the knowledge-base test already asserts it is left out) |
| [Art 51, 52, 53, 54, 55](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_51) | General-purpose models: classification, notification, duties, authorised representative, systemic risk | GPAI model provider | 2 Aug 2025 | binding | yes (5) | Art55, Art53 | ALREADY (Art53, Art55 rules). Art54 becomes its own rule (below) |
| [Art 54](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_54) | Model provider outside the EU appoints an authorised representative | GPAI model provider (third country) | 2 Aug 2025 | binding | yes (1) | Art53 | ADD RULE `Art54` (own rule). Today only prose inside the Art53 rule |
| [Art 56](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_56) | Codes of practice for general-purpose models (Art 56(6) amended by Reg. 2026/1744) | GPAI model provider | 2 Aug 2025 | guidance (a code a provider may follow; not itself a duty) | no | n/a | ADD to KB; cite inside rules Art53, Art55 |
| [Art 57](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_57) | AI regulatory sandboxes (Art 57 amended by Reg. 2026/1744; national sandbox operational by 2 Aug 2027) | provider (right to apply) | 2 Aug 2026 | binding (a right, not a duty) | no | n/a | ADD to KB; cite inside rule Art60 as the alternative to real-world testing |
| [Art 58, 59](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_58) | Sandbox arrangements (Commission acts); further use of personal data in a sandbox for listed public-interest areas | authorities only / sandbox participants | 2 Aug 2026 | binding | no | n/a | EXCLUDE: Art 58 is a Commission act; Art 59 reaches only participants building listed public-interest systems. Owner may want Art 59 next |
| [Art 60](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_60) | Real-world testing of high-risk systems outside a sandbox: plan, authority approval, registration, consent, six months, incidents | provider (prospective) | 2 Aug 2026 | binding | no | n/a | ADD RULE `Art60` + KB entry |
| [Art 60a](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_60a) | Member States may allow real-world testing for Section B products (added by Reg. 2026/1744) | Member States | 2 Aug 2026 | binding | no | n/a | EXCLUDE: a Member State option for Section B products; no operator duty until a state adopts a framework |
| [Art 61](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_61) | Informed consent for real-world testing | provider (prospective) | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rule Art60 |
| [Art 62](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_62) | Measures for SMEs and start-ups: priority sandbox access, training, channels | provider / deployer (SMEs) | 2 Aug 2026 | binding (support, not duty) | no | n/a | ADD to KB; cite inside rules Art60 and Art17 |
| [Art 63](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_63) | Simplified quality system for SMEs (amended by Reg. 2026/1744) | provider (SMEs) | 2 Aug 2026 | binding (a relief) | no | n/a | ADD to KB; cite inside rule Art17 |
| [Art 64-70](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_64) | AI Office, Board, panels, national authorities (Art 64, 69, 70 amended by Reg. 2026/1744) | authorities only | 2 Aug 2025 | binding | no | n/a | EXCLUDE: governance; no operator duty |
| [Art 71](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_71) | EU database run by the Commission | authorities only | 2 Aug 2026 | binding | no | n/a | EXCLUDE: the provider's duty to register is Art 49 |
| [Art 72, 73](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_72) | Post-market monitoring; serious incidents | provider | 2 Aug 2026 on its face; 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (2) | Art72, Art73 | ALREADY |
| [Art 74(12), (13)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_74) | Providers give authorities access to data sets, API and, where necessary, source code | provider | 2 Aug 2026 | binding | no | n/a | ADD to KB (the two paragraphs, verbatim); cite inside rule Art20 |
| [Art 74 (rest), 75-78](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_74) | Market surveillance, AI Office competence (Art 75 amended; Art 75a-75d added by Reg. 2026/1744), confidentiality | authorities only | 2 Aug 2026 | binding | no | n/a | EXCLUDE: authorities' powers and procedure; an operator's duty to answer them is Art 21 and Art 74(12), (13) |
| [Art 79](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_79) | Procedure for AI systems presenting a risk; operator takes corrective action | provider / importer / distributor | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rule Art20 |
| [Art 80](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_80) | Authority may re-assess a system the provider classed as not high-risk | provider | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rule 6-4 |
| [Art 81](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_81) | Union safeguard procedure | authorities only | 2 Aug 2026 | binding | no | n/a | EXCLUDE: Commission and Member States |
| [Art 82](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_82) | A compliant system that still presents a risk | provider / importer / distributor | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rule Art20 |
| [Art 83](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_83) | Formal non-compliance (missing marking, declaration, registration, representative, documentation) | provider | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rule Art43 |
| [Art 84](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_84) | EU AI testing support structures | authorities only | 2 Aug 2026 | binding | no | n/a | EXCLUDE: Commission |
| [Art 85](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_85) | Anyone may complain to a market surveillance authority | natural and legal persons (a right; no duty on operators) | 2 Aug 2026 | binding | yes (1) | **no rule cites it** | CITE: inside rule Art86 and printed in the report's small print as a customer-facing fact |
| [Art 86](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_86) | Right to explanation | deployer | 2 Aug 2026 on its face; 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (1) | Art86 | ALREADY |
| [Art 87](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_87) | Directive (EU) 2019/1937 protects people who report infringements | all operators (staff) | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite in the report's small print |
| [Art 88-90, 94](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_88) | Commission monitoring of model providers, alerts, procedural rights | authorities only | 2 Aug 2026 | binding | no | n/a | EXCLUDE: Commission and AI Office procedure |
| [Art 91, 92, 93](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_91) | Commission may request documents, run evaluations, request measures from model providers | GPAI model provider | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rules Art53 and Art55 |
| [Art 95](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_95) | Voluntary codes of conduct for non-high-risk systems | provider / deployer | 2 Aug 2026 | binding (encouragement only) | no | n/a | ADD to KB; cite inside rule 6-2 where the tool is not high-risk |
| [Art 96-98](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_96) | Commission guidelines, delegated acts, committee | authorities only | 2 Aug 2026 | binding | no | n/a | EXCLUDE: the guidelines themselves are in the base as EC-* entries |
| [Art 99](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_99) | Penalties (amended by Reg. 2026/1744: (4)(da), (6a)) | all operators | 2 Aug 2025 | binding | yes (1) | 5-1-a, 5-1-b, 5-1-ba, 5-1-bb, +6 | ALREADY |
| [Art 100](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_100) | Fines on EU institutions | authorities only | 2 Aug 2025 | binding | no | n/a | EXCLUDE: EU institutions only |
| [Art 101](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_101) | Fines on model providers | GPAI model provider | 2 Aug 2026 | binding | yes (1) | Art55 | ALREADY |
| [Art 102-110](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_102) | Amendments to other Union acts | authorities only | 27 Jul 2026 (Art 113(d)) | binding | no | n/a | EXCLUDE: amend other acts; no direct duty on our users |
| [Art 111(1)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_111) | Large-scale IT systems in Annex X placed before 2 Aug 2027: comply by 31 Dec 2030 | provider (Annex X systems) | 31 Dec 2030 | binding | no | n/a | EXCLUDE: a narrow public-sector niche; owner may want it next |
| [Art 111(2), (3), (4)](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_111) | Transition for high-risk systems, model providers, synthetic-content providers | provider / deployer / GPAI model provider | as stated | binding | yes (3) | Art9, Art10, Art11, Art12, +18 | ALREADY |
| [Art 112](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_112) | Commission evaluation and review | authorities only | 2 Aug 2026 | binding | no | n/a | EXCLUDE: Commission |
| [Art 113](https://publications.europa.eu/resource/celex/02024R1689-20260727#art_113) | Entry into force and dates (amended by Reg. 2026/1744) | all operators | - | binding | yes (1) | 5-1-a, 5-1-b, 5-1-ba, 5-1-bb, +28 | ALREADY |
| [Annex I](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_I) | Union harmonisation legislation (amended by Reg. 2026/1744) | provider | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | yes (1) | **no rule cites it** | CITE: statically inside rule 6-2 (was only reachable through a run-time path) |
| [Annex II](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_II) | Criminal offences list for Art 5(1)(h) | authorities only | 2 Feb 2025 | binding | no | n/a | EXCLUDE: used only by the law-enforcement exception; rule 5-1-h already sends a lawyer |
| [Annex III](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_III) | High-risk areas | provider / deployer | 2 Dec 2027 | binding | yes (9) | 6-2, Art43 | ALREADY |
| [Annex IV](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_IV) | Contents of the technical documentation | provider | 2 Dec 2027 (Annex III) / 2 Aug 2028 (Annex I) | binding | no | n/a | ADD to KB; cite inside rule Art11 |
| [Annex V](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_V) | Contents of the written declaration (Art 47) | provider | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rule Art43 |
| [Annex VI](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_VI) | Assessment procedure based on internal control | provider | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rule Art43 |
| [Annex VII](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_VII) | Procedure with a notified body | notified bodies / provider | 2 Aug 2026 | binding | no | n/a | EXCLUDE: run by the outside body; the Art43 rule says when it is needed |
| [Annex VIII](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_VIII) | Information for the EU database | provider | 2 Aug 2026 | binding | yes (1) | 6-4 | ALREADY |
| [Annex IX](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_IX) | Information for registering real-world tests | provider (prospective) | 2 Aug 2026 | binding | no | n/a | ADD to KB; cite inside rule Art60 |
| [Annex X](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_X) | Large-scale IT systems | authorities only | - | binding | no | n/a | EXCLUDE: see Art 111(1) |
| [Annex XI, XII](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_XI) | Documentation a model provider keeps and gives downstream providers | GPAI model provider | 2 Aug 2025 | binding | no | n/a | ADD to KB; cite inside rule Art53 |
| [Annex XIII](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_XIII) | Criteria for designating a model with systemic risk | GPAI model provider | 2 Aug 2025 | binding | no | n/a | ADD to KB; cite inside rule Art55 |
| [Annex XIV](https://publications.europa.eu/resource/celex/02024R1689-20260727#anx_XIV) | Codes for notified-body scope (added by Reg. 2026/1744) | notified bodies | 2 Aug 2026 | binding | no | n/a | EXCLUDE: notified bodies |
| Commission guidelines | Prohibited practices, definition of AI system, general-purpose AI, high-risk classification, Art 50, AI literacy Q&A | all operators | n/a | guidance | yes (6) | 5-1-a, 5-1-b, 5-1-ba, 5-1-bb, +14 | ALREADY (guidance, never a duty) |

### Counts of the decisions (command: `node gen.mjs` over the row data; the same rows drive the table above)

- already covered, no change: 29 rows
- cite an id already in the base: 5 rows
- new knowledge-base entry, cited inside an existing rule: 29 rows
- excluded with a written reason: 24 rows
- new rule: 5 rows
- total rows: 92

## Excluded provisions, with the reason

The decision column carries each reason. In short, the exclusions fall into five groups:

1. **Duties of authorities, the Commission, the AI Office or notified bodies**: Arts 28 to 39, 44 to 46, 58, 64 to 71, 74 (rest), 75 to 78, 75a to 75d, 81, 84, 88 to 90, 94, 96 to 98, 100, 112; Annexes II, VII, X, XIV.
2. **Options for Member States**: Art 60a.
3. **Savings clauses and definitions no rule's wording turns on**: Art 50(6), other Art 3 points.
4. **Narrow niches kept for the owner's call**: Art 59 (further use of personal data in a sandbox), Art 111(1) (Annex X IT systems).
5. **The law-enforcement authorisation regime**: Art 5(2) to (8).

## What is left, and what the owner may want next

All from the official text read here:

- **Art 25(2)** (as replaced by Reg. 2026/1744): the *initial* provider must cooperate with whoever turns its system into a high-risk one, unless it clearly specified the system is not to be changed that way; a fine applies under Art 99(4)(da). Needs a new question about how others use the tool and an owner decision on how to ask it.
- **Art 59**, **Art 111(1)** (above).
- **Guidance the Act promises** and the owner could add as `EC-*` entries when published: guidance and template on the post-market monitoring plan (Art 72(3), due by 2 Sep 2027); the simplified technical-documentation form (Art 11(1)); Commission guidelines on the simplified quality system for SMEs (Art 63(1)); guidelines on Art 8(2), 9(10) and 17(3) for Section A products (Art 96(1)(g), due by 1 Aug 2027); the AI Office template for the fundamental-rights impact assessment questionnaire (Art 27(5)); codes of practice for marking and labelling synthetic content (Art 50(7)).
- **Recitals worth a pointer in the report** (original text): 83 (importers and distributors), 82 (authorised representatives), 141 (real-world testing), 170 (complaints, Art 85), 172 (reporting persons, Art 87).
- **A public-facing sector page** per Annex III area (the gap analysis, row 13).

## After this ticket (T-052)

Counts from tools, commands shown.

| What                                      | Before | After | Command                                                                                            |
| ----------------------------------------- | ------ | ----- | -------------------------------------------------------------------------------------------------- |
| Provision ids in the knowledge base       | 93     | 132   | `pnpm exec tsx` over `PROVISIONS_2026_11` (length and unique ids)                                  |
| Ids never cited at runtime (all scenarios, single-answer variations, 200 random sets, every report) | 8 | 0 | `packages/engine/src/knowledge/coverage.test.ts` (derives the domain from the knowledge base) |
| Full-track rules                          | 43     | 48    | `FULL_RULES.length`                                                                                |
| Full-track questions (facts)              | 34     | 37    | `FULL_FACTS.length`                                                                                |
| Scripted scenarios                        | 11     | 15    | `FULL_SCENARIOS.length`                                                                            |
| Legal content version                     | 2026.11 | 2026.12 | `LEGAL_CONTENT_VERSION`; T-051 compares saved reports against it                                 |
| Questions to reach every verdict, 11 old scenarios | 209 | 219 | `pnpm exec tsx scripts/measure-questions.ts` (baseline from `origin/main`)                    |
| Questions, all 15 scenarios, old order vs ranked | 305 | 304 | same command, `asked(catalogue)` against `asked(ranked)`                                      |

The coverage exclusion list is empty: every one of the 132 provisions is cited by a verdict or by
the report. The provisions in the "excluded" group above are excluded from becoming *rules*, not
from the knowledge base; where a rule or the report cites them as context they count as cited.
\n- Copy check: `pnpm exec tsx scripts/check-knowledge-copy.ts` re-reads the official text and checks all 39 added entries (311 paragraphs, 0 differences).
