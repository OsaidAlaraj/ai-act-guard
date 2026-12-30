# Keel as a real EU-law tool: research report

Date: 2026-12-18 · Status: research only, nothing built, nothing committed.
Staff assumption (fixed by the user): **one developer, one lawyer, AI resources** (coding agents,
hosted model APIs, rented GPUs).

## How to read the numbers

- **[S]** = sourced, URL given. **[E]** = my estimate, assumptions shown. **[V]** = I ran it myself
  in this session. Nothing here is measured on Keel.
- Rate assumptions behind every money figure [E]: lawyer €100–200 per hour (EU freelance, varies a
  lot by country and seniority); developer €6,000–10,000 per month contractor-equivalent;
  GPU rental €2–4 per H100-hour (spot/cloud, varies); hosted API spend small compared with people.
  Change these and every total moves proportionally.

## 0. The idea in one page (for approval)

**Vision.** Keel becomes "the EU-law decision engine for small companies": for one question
("which rules apply to my AI tool?") it gives a decisive, cited, replayable answer that a lawyer
has approved at the rule level, and it extends law by law (AI Act, then GDPR, then connected-product
law). Harvey's and Legora's level of quality is reached on **one narrow job**, not on everything
lawyers do.

**Core bet.** Do **not** train an "EU law model". Build an EU-law **system**: official text in, a
lawyer-approved rules layer, models only for reading and explaining, a critic, and a public,
lawyer-written accuracy record. The moat is the approved rules, the test set, the change tracking
and the SME price, not model weights.

**What you are asked to approve:** (1) the architecture in section 3 (Option B), (2) the first 4–6
week build list in section 7, (3) the lawyer commitment (60–100 h in the first 3 months), (4) the
"do not" list in section 7.

## 0.1 What makes Harvey and Legora strong (and what transfers to Keel)

All statements about vendors are from their own pages or third-party summaries, so they are
marketing-grade evidence, not audits.

| Strength                         | What they do [S]                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Transfers to Keel?                                                                                                                                                    |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workflow product, not a chat box | Harvey: Assistant, Vault (bulk document analysis), Knowledge (research over 500+ sources, vendor figure), Workflows/Agents with step logs and cited output [S](https://www.harvey.ai/blog/tag/technical). Legora: Tabular Review (same questions across many documents, each answer cited), Word add-in, Playbooks (rule sets with starting positions and fallbacks), Workflows [S](https://legora.com/product/tabular-review)                                                                                                                            | **Yes, in miniature.** Keel's equivalent: a fixed legal-test flow, a cited report, and rule sets ("playbooks") that are literally rules-as-code.                      |
| Owned evaluation                 | Harvey BigLaw Bench: lawyer-written rubrics per task, separate answer score and source score, a hallucination rate defined as hallucinated sentences over total sentences (they report ~0.2% for Harvey Assistant, 0.7% for Claude; vendor figures) [S](https://harvey.ai/blog/biglaw-bench-hallucinations), [S](https://raw.githubusercontent.com/harveyai/biglaw-bench/main/README.md). Independent reimplementation with a "no material hallucination" gate and a three-judge panel: [S](https://artificialanalysis.ai/es/articles/harvey-lab-aa-v1-1) | **Yes, the most important lesson.** Keel's golden set plus rubric scoring plus a "citation exists" source score, published openly.                                    |
| Lawyers inside the company       | Harvey's research team is attorneys writing the rubrics [S, same README]                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | **Yes.** Keel's one lawyer is the equivalent of that team; the review UI is how one person scales.                                                                    |
| Content partnerships             | Harvey–LexisNexis alliance: primary law, Shepard's citations, joint workflows; before that Harvey used public databases [S](https://www.lexisnexis.com/community/amp-pressroom/lexisnexis-and-harvey-announce-strategic-alliance-to-integrate-trusted-high-quality-ai-technology-and-legal-content-and-develop-advanced-workflows)                                                                                                                                                                                                                        | **Partly.** EU primary law is free and official (Cellar, tested below), so Keel needs no content deal for its first laws. Commentary and case law may need one later. |
| Enterprise trust                 | Harvey states it does not train on client data (vendor claim via LexisNexis post). I could not confirm Legora's SOC 2 or EU hosting from the pages I reached                                                                                                                                                                                                                                                                                                                                                                                              | **Yes, cheaply.** Keel already hosts in Frankfurt; "no training on customer data" is a Keel rule. Formal audits (SOC 2/ISO 27001) are a later cost [E].               |
| Distribution and capital         | Harvey ~$11B, Legora $5.6–8.8B (conflicting reports), $1B+ raised [S](https://sacra.com/research/100m-year-harvey-for-the-rest-of-the-world/)                                                                                                                                                                                                                                                                                                                                                                                                             | **No.** Keel cannot match breadth, data deals or headcount, and should not try.                                                                                       |

**What Keel can do better than them (honest version).**

1. **Verdicts, not drafts.** They are copilots; the lawyer judges the output. Keel gives a
   rules-based verdict with the rule, the provision and the evidence visible. A research
   prototype/Stanford-style failure mode (confident wrong citation) is structurally harder when the
   verdict comes from a rule and the citation is checked mechanically.
2. **The buyer.** Non-lawyer SME owners and in-house generalists, price in the hundreds of euros
   per year [E], not €250–1,000 per seat per month.
3. **EU-first.** Official text in all 24 languages, national-law differences as explicit rule
   variants, EU data residency by default.
4. **Public accuracy record.** Publish the golden-set results and the failure list. Large vendors
   publish selected benchmarks; a small company can win trust by being more open.

**Where they are stronger and Keel must not compete:** document review at scale, drafting and
redlining, case-law research, firm integrations. They could also add an AI Act checker in a
quarter if the market looks big [E].

## 0.2 Read-only validations I ran in this session

| Claim                                                             | How I tested it                                                                                                                                                                                                                      | Result                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Official EU law is machine-readable from Cellar in many languages | `curl -H "Accept: application/xhtml+xml" -H "Accept-Language: <eng\|deu>" https://publications.europa.eu/resource/celex/<celex>` for GDPR (32016R0679), CRA (32024R2847), Data Act (32023R2854), PLD (32024L2853), NIS2 (32022L2555) | All ten calls returned HTTP 200. Distinct `id="art_N"` anchors counted: GDPR 99, CRA 71, Data Act 50, PLD 24, NIS2 46, **identical in English and German**, so article ids are stable across languages [V]. (Anchor count is a structure check, not a full parse; CRA/NIS2 anchor numbers should be confirmed against the OJ.) |
| A law-change detector is feasible on free data                    | SPARQL on `https://publications.europa.eu/webapi/rdf/sparql`: acts with `cdm:resource_legal_amends_resource_legal` pointing at CELEX 32024R1689                                                                                      | Returned CELEX **32026R1744**, the Digital Omnibus, i.e. the detector finds the real amendment [V]. It returned one result for a limit of 20, so it works on this case; I have not tested corrigenda or consolidated versions, or how late the data lags after publication.                                                    |
| Open models can be used commercially                              | Hugging Face API `cardData.license`                                                                                                                                                                                                  | EuroLLM-22B-Instruct Apache-2.0, Apertus-70B-Instruct Apache-2.0, Teuken-7B-commercial Apache-2.0, SaulLM-7B-Instruct MIT, LEMUR dataset MIT, multi_eurlex CC BY 4.0 [V].                                                                                                                                                      |
| Legal RAG tools really hallucinate                                | Stanford study (secondary reading of the paper's summary)                                                                                                                                                                            | 17%+ hallucination in leading tools; they marketed "hallucination-free" [S].                                                                                                                                                                                                                                                   |
| Rules-first plus lawyer review is the accepted pattern            | Literature search (section 1.4)                                                                                                                                                                                                      | Several papers use the LLM for extraction/translation and a symbolic engine for the verdict [S]. Not proof it works for the AI Act; that is what Phase 1 tests.                                                                                                                                                                |

Not validated: whether a model can draft AI Act rules a lawyer approves in under an hour each
(central assumption of Option B; test first, see section 7); how much lawyer time a golden set
really takes; anyone's willingness to pay.

## 1. Landscape

### 1.1 Open models

| Item                                            | What it gives Keel                                       | Licence                                                                                                                                                               | EU languages                                   | Commercial use                         | Maturity / caveat                                                                                                        |
| ----------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| SaulLM-7B (Equall; also 54B, 141B)              | Legal-continued-pretrained Mistral-7B                    | MIT [V: HF API says `mit`] [S](https://arxiv.org/pdf/2403.03883)                                                                                                      | English only                                   | Yes (but it sits on Mistral 7B)        | 2024, English corpus of ~30B tokens; model card warns of wrong output. Useful as a baseline, not a core.                 |
| EuroLLM-22B (also 9B)                           | Fully open base trained for all 24 EU official languages | Apache-2.0 [V: HF API `apache-2.0`] [S](https://arxiv.org/html/2602.05879v1)                                                                                          | All 24 + 11                                    | Yes                                    | 2026 release, ~4T tokens. Not legal-specific. Best open candidate for an EU-language fact reader or small fine-tune.     |
| Apertus 8B / 70B (Swiss AI)                     | Fully open (data recipes, code), claims 1000+ languages  | Apache-2.0 [V: HF API] [S](https://web3.arxiv.org/abs/2509.14233)                                                                                                     | Broad, includes the EU languages               | Yes                                    | Strong openness and compliance story (opt-out respected). Quality vs closed models for legal reading not measured by me. |
| Teuken-7B                                       | Trained on all 24 EU languages                           | **Only the `commercial-v0.4` build is Apache-2.0** [V]; v0.6 is CC BY-NC [S](https://www.iais.fraunhofer.de/en/press-events/press-releases/press-release-241126.html) | All 24                                         | Only the commercial build              | Project ended 2025; licence trap between variants.                                                                       |
| Mistral / Llama / Qwen bases                    | General strong open bases                                | Mistral and Qwen mostly Apache-2.0; Llama has its own community licence with conditions [E: check the exact model card before use]                                    | Good on big EU languages, weaker on small ones | Check each card                        | Moving fast; pin versions.                                                                                               |
| Legal-BERT family, MultiLegalPile models        | Small encoders for classification/retrieval              | Models/scripts Apache-2.0; the MultiLegalPile corpus is mostly CC BY-NC-SA with permissive sub-parts [S](https://arxiv.org/html/2306.02069v3)                         | Multilingual (24 in LEXTREME)                  | Models yes; data check per subset      | Old tech, cheap, good for classifiers.                                                                                   |
| Closed hosted models (Claude, GPT, Mistral API) | Best reading and explaining quality today                | Per vendor terms                                                                                                                                                      | All                                            | Yes, via EU routes with zero retention | Already behind Keel's gateway.                                                                                           |

### 1.2 Datasets and sources

| Item                                            | What it gives                                                                   | Licence                                                                                                                                          | Notes                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EU legislation via Cellar (Publications Office) | Official text in XHTML/Formex, all 24 languages, versioned, consolidated texts  | Reuse under Commission Decision 2011/833/EU, generally CC BY 4.0 with attribution and no distortion [S](https://data.europa.eu/copyright-notice) | **[V]** `curl -H "Accept: application/xhtml+xml" https://publications.europa.eu/resource/celex/32024R1689` returned HTTP 200, 1.26 MB XHTML (Formex-derived). The SPARQL endpoint `https://publications.europa.eu/webapi/rdf/sparql` also answered 200. Keel's knowledge base already uses these copies. |
| MultiEURLEX                                     | 65k EU laws, 23 languages, topic labels                                         | CC BY 4.0 [V: HF API `cc-by-4.0`] [S](https://arxiv.org/pdf/2109.00904)                                                                          | Classification, not legal reasoning.                                                                                                                                                                                                                                                                     |
| LEXTREME                                        | 11 legal NLU datasets, 24 languages                                             | Per dataset, no single licence [S](https://arxiv.org/html/2301.13126v3)                                                                          | Good for multilingual sanity checks.                                                                                                                                                                                                                                                                     |
| LEMUR                                           | 24,953 EUR-Lex environmental documents, 25 languages, for retrieval fine-tuning | MIT [V: HF API] [S](https://arxiv.org/html/2602.09570)                                                                                           | Environment only. Shows the method (contrastive embedding fine-tune on EU law, gains largest for low-resource languages), not our domain data.                                                                                                                                                           |
| LegalBench                                      | Legal reasoning tasks (US-centric)                                              | Per task: CC BY-NC, CC BY-SA, MIT mixed [S](https://arxiv.org/pdf/2308.11462)                                                                    | Not EU; not usable commercially task by task without checking.                                                                                                                                                                                                                                           |
| Pile of Law                                     | 256 GB mostly US/Canada legal text                                              | CC BY-NC-SA 4.0 tag [S](https://huggingface.co/datasets/pile-of-law/pile-of-law)                                                                 | Non-commercial: **licence trap** for training a product.                                                                                                                                                                                                                                                 |
| MLEB (Isaacus)                                  | 10 legal retrieval datasets incl. EU                                            | Open, per-dataset licences, I could not confirm the licence text [S](https://arxiv.org/html/2510.19365v1)                                        | Use for embedding model choice; check cards.                                                                                                                                                                                                                                                             |
| CURIA / EUR-Lex case law                        | CJEU judgments                                                                  | Same EU reuse regime as above; I did not test access                                                                                             | Needed for GDPR-style interpretation later; AI Act has almost no case law yet [E].                                                                                                                                                                                                                       |

### 1.3 RAG and evaluation tools

- **LRAGE**: open evaluation toolkit for legal RAG (swap corpus, retriever, reranker, LLM, metric),
  built on lm-eval-harness; validated on Korean, English, Chinese benchmarks, not on EU law
  [S](https://arxiv.org/abs/2504.01840). Useful as a pattern; Keel's needs are narrower, so a
  small in-repo harness is likely better than adopting it whole [E].
- **Ragas**: faithfulness and context metrics using a judge model; Apache-2.0 [V: LICENSE file
  header]. Judge-model scoring costs extra calls [S](https://www.datacamp.com/tutorial/rag-evaluation-with-ragas).
  Judge metrics are weak for law; lawyer-written reference answers stay the real test [E].
- **Citation grounding** (techniques, all well known, none unique): retrieve by provision id, force
  the model to quote spans, then check mechanically that every quote exists in the cited
  provision and every id resolves. Keel's `LegalKnowledgePort` already restricts citations to the
  knowledge base; the missing piece is the automatic quote-exists check [E].
- **Evidence on why this matters**: Stanford found leading commercial legal RAG tools hallucinate
  in roughly 17% or more of queries; Lexis+ AI answered 65% accurately, Westlaw AI 42%
  [S](https://hai.stanford.edu/news/ai-trial-legal-models-hallucinate-1-out-6-queries).
  Marketing of "hallucination-free" was disputed. This is Keel's argument for rules-first.

### 1.4 Rules-as-code and neuro-symbolic work

| Item                               | What it is                                                                                                                                                                | Licence / status                                                                                                            | Fit for Keel                                                                                                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catala                             | Language for law with default logic, built with lawyers, compiles to Python/OCaml/JS                                                                                      | Apache-2.0, "yet unstable" [S](https://github.com/catalalang/catala)                                                        | Best-in-class idea; good for tax/benefits arithmetic. AI Act tests are classification trees over facts, so plain typed TypeScript rules with provision ids may be enough [E]. |
| LegalRuleML (OASIS)                | XML standard for legal rules, defeasibility, deontic ops                                                                                                                  | OASIS Standard 2021 [S](https://docs.oasis-open.org/legalruleml/legalruleml-core-spec/v1.0/legalruleml-core-spec-v1.0.html) | Interchange format. Heavy; use only if a customer or regulator demands it.                                                                                                    |
| OpenFisca                          | Rules-as-code engine for tax/benefits                                                                                                                                     | Open source; licence not verified by me (the core LICENSE fetch failed)                                                     | Arithmetic laws, wrong shape for qualitative tests.                                                                                                                           |
| Catala-from-LLM research           | "Translating Tax Law to Code with LLMs": benchmark; GPT-4.1 few-shot gave 88.8% syntactically valid Catala on French tax law [S](https://aclanthology.org/2025.nllp-1.4/) | Research                                                                                                                    | Shows model-drafts-rule works syntactically; **semantic** correctness is the lawyer's job.                                                                                    |
| Defeasible deontic logic with LLMs | Extracting rules from text [S](https://arxiv.org/html/2506.08899v3)                                                                                                       | Research                                                                                                                    | Same conclusion: model extracts, symbolic layer checks.                                                                                                                       |
| Logic programs + LLM for tax       | Model writes logic program, trusted engine executes [S](https://arxiv.org/html/2508.21051v2)                                                                              | Research                                                                                                                    | Same pattern as Keel's non-negotiables.                                                                                                                                       |

**What the literature agrees on:** LLMs are good extractors and translators inside a pipeline with
a symbolic checker; they are not good standalone deciders. That is Keel's current design.

## 2. Architectures (all keep non-negotiables a to e)

Reference points in the repo [V]: `packages/engine/src/full/rules.ts` (794 lines, `FULL_RULES`,
`evaluateFullRules`), `packages/engine/src/knowledge/` (provisions with id, text, `binding`,
`appliesFrom`, `sourceUrl`; version `2026.11`, text verbatim from Cellar copies of Reg. 2024/1689
and Reg. 2026/1744).

### Option A: "Verified rules, model reads" (the current design, hardened)

Keep hand-written TypeScript rules; add (1) an automatic **citation check** that every cited id
resolves and every quoted span exists, (2) a **lawyer-written golden set** with a scorer,
(3) **replay**: each verdict stores rule ids, KB version, inputs, so it can be re-run.
Models only read the website and explain. **Novelty:** low (good practice, not new). **Edge:**
trust, but it does not scale to many laws by hand.

### Option B: "Draft-and-approve rules pipeline" (recommended)

Add the innovative part, without letting a model decide anything:

1. **Ingest** the official text from Cellar into the KB (already done for the AI Act): per-article
   ids, language versions, consolidation date.
2. **Rule drafting assistant** (model): for one article, propose a rule as structured data
   (typed question set, conditions, outcomes, cited provision ids) in a small rules DSL that the
   pure engine interprets. The model sees only official text, never customer data.
3. **Lawyer review UI**: side-by-side official text and drafted rule, run on synthetic cases, approve
   or edit. Only approved rules get a version stamp. Lawyer time is the scarce resource, so the UI
   must make review fast [E].
4. **Critic** (second model, different vendor): reads a verdict and the cited provisions and
   challenges it; any disagreement routes to expert review. It never overrules a rule.
5. **Law-change detector**: poll Cellar/EUR-Lex for amendments and corrigenda of watched CELEX
   ids; diff the consolidated text; list the rules and persona fields touched; open a review task
   for the lawyer. Nothing auto-changes.
6. Engine stays pure: rules are data (JSON/TypeScript), models run only in `packages/gateway`.

**Novelty:** the pieces (LLM drafting rules, critic models, change monitoring) exist in research
and in big-firm tools; the combination **for SME self-service with approved, versioned,
replayable rules and visible citations** is not something I found offered. I did not search
exhaustively, so "not found" is weak evidence [E].

### Option C: "Own EU-law model" (train or fine-tune)

Continue-pretrain or fine-tune an open base (EuroLLM-22B or Apertus) on EU legal text, plus a
fine-tuned embedding model (LEMUR-style) for retrieval in 24 languages.

- Compute [E]: a LoRA fine-tune of a 9–22B model on a few thousand to tens of thousands of
  examples: roughly 50–500 GPU-hours, €100–2,000 per run; continued pretraining at SaulLM scale
  (30B tokens) is far more, order of €50,000–300,000, and needs expert ML staff Keel does not have.
- Risk: it does not make verdicts trustworthy (Stanford result above applies to fine-tuned
  systems too). It adds model hosting, evals, and licence work.
  **Novelty:** SaulLM did it in English; an EU-multilingual legal model would be genuinely novel
  but is a research programme, not a product feature. **Edge for SMEs:** weak; customers pay for
  correct answers, not for weights.

### Smaller ideas, honest rating

| Idea                                                | Verdict                                                                                                                                                                                                                                |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rules-as-code compiled from text with lawyer review | Not new in research (Catala, others); new as an SME product for EU regulation. **Worth building.**                                                                                                                                     |
| Legal-text-to-rule drafting assistant               | Research exists; the engineered lawyer-in-the-loop UI is the value. **Worth building.**                                                                                                                                                |
| Law-change detector                                 | Easy to build on Cellar; competitors have alerts, few link them to rules and personas. **Cheap, high value.**                                                                                                                          |
| Verifier/critic model                               | Known technique; useful safety net. **Build, small.**                                                                                                                                                                                  |
| Small fine-tuned fact extractor                     | Marginal gain over prompted frontier models for English; may help cost and EU-language reading. **Later, only if API spend or privacy demands it.**                                                                                    |
| 24 languages                                        | Cellar gives official text in all 24; reading input in any language already works with frontier models. UI and reports stay English first; add 3–4 languages with a native-speaking lawyer review. **Defer full 24; do not claim it.** |
| Training on consented, de-identified client cases   | High GDPR and professional-secrecy risk, tiny data for a long time. **Do not do before ~1,000 consenting customers, if ever.**                                                                                                         |

## 3. Expansion path after the AI Act

Customer pain and rule-ability are my judgement [E]; dates and facts cited where sourced.

| Rank | Law                                       | Why for a small firm with an AI tool                                                                                                                                                                                                                                                                                       | Rule-ability                                                                                                                | Effort (1 dev + 1 lawyer) [E]                |
| ---- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 1    | **GDPR**                                  | Every AI tool processes personal data; biggest everyday pain (lawful basis, DPIA, processors, transfers); EDPB Opinion 28/2024 adds model-specific points [S](https://edpb.europa.eu/system/files/2024-12/edpb_opinion_202428_ai-models_en.pdf)                                                                            | Medium. Many tests are balancing (legitimate interest), so Keel must say "can't tell, here is what decides it" and escalate | 3–5 months, lawyer 120–250 h                 |
| 2    | **Product Liability Directive 2024/2853** | Brings software and AI into strict liability; Member States must transpose by 9 Dec 2026 [S](https://www.faegredrinker.com/en/insights/publications/2026/9/september-2026-eu-compliance-deadlines-for-connected-product-manufacturers)                                                                                     | Medium; national transposition differs                                                                                      | 1.5–3 months, lawyer 60–120 h                |
| 3    | **Cyber Resilience Act**                  | Applies to products with digital elements; reporting duties from 11 Sep 2026 [S](https://www.mondaq.com/eu-cyber-resilience-acts-new-vulnerability-and-incident-reporting-requirements-for-products-with-digital-elements-entered-into-force/1846666); main duties date reported as 11 Dec 2027 by one source (unverified) | High (scope tests + classes)                                                                                                | 2–4 months, lawyer 80–160 h                  |
| 4    | **Data Act**                              | Applies since 12 Sep 2025; matters for connected products and cloud switching [S](https://www.faegredrinker.com/en/insights/publications/2026/9/september-2026-eu-compliance-deadlines-for-connected-product-manufacturers)                                                                                                | Medium-high                                                                                                                 | 2–3 months, lawyer 70–130 h                  |
| 5    | **NIS2**                                  | Only if the firm is in scope by sector/size; transposition is national, so rules multiply by country                                                                                                                                                                                                                       | Medium; national variation                                                                                                  | 3–5 months for 3 countries, lawyer 100–200 h |
| 6    | **DSA**                                   | Relevant to platforms, not most AI-tool SMEs                                                                                                                                                                                                                                                                               | Medium                                                                                                                      | 2–3 months                                   |

Recommendation: GDPR first (largest pain, and an AI Act user always meets it), PLD second
(small, timely), then CRA and Data Act as one "connected product" bundle.

## 4. Plan

Time and cost ranges are estimates [E]. People cost = lawyer hours × €100–200 plus developer
months × €6–10k. AI/infra cost is separate.

### Phase 1: months 0–3 "Trustworthy AI Act core"

- **Dev/AI:** citation check (quote exists in cited provision), replay record per verdict, golden-set
  scorer, rules-as-data refactor behind the engine's existing port, change-detector prototype
  watching Reg. 2024/1689 and Reg. 2026/1744 on Cellar.
- **Lawyer:** write and review the golden set (see gate), approve the AI Act rule set, set the
  escalation rulebook. **Minimum 60–100 h.**
- **People cost:** dev 3 months €18–30k; lawyer €6–20k.
- **AI/infra:** API tests, hosting, evals €500–3,000 total.
- **Gate to pass:** on ≥100 lawyer-written cases (balanced across roles and outcomes, including
  traps): verdict agreement with lawyer ≥ 95% on cases that Keel answers; **0 wrong "doesn't apply"
  on high-risk cases**; 100% of citations resolve; replay reproduces the same verdict 100%; a
  held-out 30 cases never used for tuning. Targets are my proposal, to be agreed with the lawyer.

### Phase 2: months 3–6 "Draft-and-approve pipeline + GDPR slice"

- **Dev/AI:** rules DSL, drafting assistant, lawyer review UI, critic model, GDPR slice (lawful
  basis, processor roles, DPIA trigger) built through the pipeline.
- **Lawyer:** reviews drafted rules; measures time per rule. **150–250 h.**
- **People cost:** dev €18–30k; lawyer €15–50k.
- **AI/infra:** €1,000–6,000.
- **Gate:** lawyer needs under ~1 hour per rule on average (if not, the pipeline is not saving
  time); GDPR golden set ≥ 50 cases at the same standards; critic catches seeded errors in ≥ 80%
  of 30 seeded-bad verdicts.

### Phase 3: months 6–12 "Second and third law, first languages"

- **Dev/AI:** PLD and CRA/Data Act bundle; German and one more language for reports; embedding
  retrieval tuned if search quality is the bottleneck (LEMUR-style fine-tune, €100–2,000 compute).
- **Lawyer:** **250–450 h** (reviews, annual re-check, language reviewers separately).
- **People cost:** dev €36–60k; lawyer €25–90k.
- **AI/infra:** €3,000–15,000.
- **Gate:** each new law passes its own golden set; every translated report reviewed by a native
  lawyer; change detector produced at least one real, correctly triaged amendment alert.

### Totals (12 months) [E]

| Path                                   | People                    | AI/compute/infra | Total        | Time to first paying use                                                                          |
| -------------------------------------- | ------------------------- | ---------------- | ------------ | ------------------------------------------------------------------------------------------------- |
| A: harden only                         | €25–50k                   | €1–4k            | €26–54k      | 3–4 months                                                                                        |
| **B: draft-and-approve (recommended)** | €85–200k                  | €5–25k           | **€90–225k** | 4–6 months narrow, 12–18 months for 3–4 laws [E, consistent with the earlier unmeasured estimate] |
| C: own model                           | €150–350k + ML specialist | €50–300k         | €200–650k    | uncertain, not recommended                                                                        |

The earlier estimate ("narrow v1 in 4–6 months, mature SME product in 12–18") is still unmeasured;
the ranges above are my construction from the rate assumptions at the top.

### Top risks

1. **Legal liability / over-claiming.** A wrong "doesn't apply" can hurt a customer. Mitigation:
   keep the "not legal advice" label and banned wording, escalate high-stakes cases, publish
   accuracy honestly, get professional indemnity and lawyer advice on terms [E: confirm with the
   lawyer; insurer quotes not obtained].
2. **Wrong-law or stale-law answers.** The Digital Omnibus moved Annex III high-risk duties to
   2 Dec 2027 and Annex I to 2 Aug 2028 (Regulation (EU) 2026/1744 per the Parliament tracker;
   I did not read the OJ final text myself) [S](https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai).
   Mitigation: `appliesFrom` dates on every provision, change detector, rule re-approval on each
   amendment, KB version printed on every report.
3. **Licence traps.** Pile of Law is CC BY-NC-SA; LegalBench is mixed non-commercial; Teuken v0.6 is
   CC BY-NC; MultiLegalPile mostly NC-SA; EU text requires attribution and no distortion.
   Mitigation: a licence column in the repo's dependency list; no NC data in any training or
   product path.
4. **Training on client data.** EDPB Opinion 28/2024: models trained on personal data are not
   automatically anonymous; legitimate interest is not a default basis and unlawful training
   data can taint a model [S](https://cms.law/en/pol/legal-updates/edpb-opinion-28-2024-key-takeaways-on-processing-personal-data-in-the-context-of-ai-models).
   Mitigation: no customer data in training; synthetic and lawyer-authored cases only.
5. **Lawyer confidentiality.** If the lawyer's own client material ever enters the system, it may
   breach professional secrecy (CCBE Code, 2025 edition [S](https://www.ccbe.eu/fileadmin/speciality_distribution/public/documents/DEONTOLOGY/DEON_CoC/EN_DEON_CoC_rev_2025.pdf);
   I could not read the PDF text, so article numbers are unverified). Mitigation: invented data
   only, written protocol with the lawyer.
6. **Fee-sharing and referral rules.** BGH 18 Apr 2024, IX ZR 89/23: payments linked to a concretely
   referred mandate breach the ban in § 49b(3) BRAO, so such agreements are void; a platform that
   charged partner law firms per insured client failed in all three instances [S](https://www.beck-aktuell.de/daily/meldung/detail/bgh-ixzr89-23-lizenzgebuehren-geblitzt-de-mandatsvermittlung-kanzleien).
   Implication: **never pay or receive a share of a fee for sending customers to a lawyer.** Keep
   the lawyer role as a fixed-fee reviewer/employee/contractor, and any "ask an expert" feature
   priced separately by the lawyer, with national-bar advice per country. Not legal advice; this is
   a flag for the lawyer to confirm for each country where Keel sells.
7. **Model drift and vendor change.** Pin model versions; rerun the golden set on every change.
8. **Reviewer bottleneck.** The single lawyer is the critical path (holidays, fatigue). Mitigation:
   review UI, small batches, and a second reviewer from Phase 3.

### Competitors, to be honest

Harvey (valued $11B, March 2026) and Legora ($5.6–8.8B, conflicting reports) sell mainly to large
firms at an estimated $250–1,000 per seat per month, though Legora is moving toward mid-sized and
in-house SMB buyers [S](https://sacra.com/research/100m-year-harvey-for-the-rest-of-the-world/)
(third-party estimates, not vendor prices). They are research copilots for lawyers. Keel is a
decision tool for non-lawyers on one narrow question with a fixed answer format. The gap is real
but not permanent: they can add an AI Act checker.

## 5. Differentiators vs Harvey and Legora (summary)

|                 | Harvey / Legora                                        | Keel                                                                       |
| --------------- | ------------------------------------------------------ | -------------------------------------------------------------------------- |
| Output          | Drafts, research, extractions a lawyer verifies        | Decisive verdict from an approved rule, with provision id and evidence     |
| Buyer           | Large and mid law firms, big in-house teams            | SME owners and generalist in-house staff                                   |
| Price           | Estimated $250–1,000 per seat/month (third party)      | Target hundreds of € per year [E, unvalidated]                             |
| Law coverage    | Broad, global, mostly US-origin                        | Narrow and deep on EU rules, expanding by law                              |
| Trust mechanism | Benchmarks and brand                                   | Public golden-set results, replayable decisions, mechanical citation check |
| Weakness        | Cannot be "decisive" for non-lawyers without liability | One-law risk, one lawyer, no brand, easy to copy if the market proves big  |

Defensibility honestly: the rules and golden set can be copied by a well-funded lawyer-plus-AI
team in months [E]. What compounds is the **approval history** (which rule was approved, by whom,
against which text version), the **accuracy record**, **customer-confirmed corrections** (only
with consent) and **speed of reacting to amendments**. These need years of operation, not
cleverness, so the first mover needs to start and stay disciplined.

## 6. Architecture diagram in words

```
Cellar (official XHTML/Formex, 24 languages)  ──►  KB builder (versioned, per-article ids, appliesFrom)
                                                         │
Amendment detector (SPARQL) ── flags changed articles ───┤
                                                         ▼
Rule drafting assistant (model, gateway only) ──► Lawyer review UI ──► Approved rules (data, versioned)
                                                                              │
Customer: link / answers / documents (untrusted data)                         ▼
   └─► Reader model (extract facts + evidence quotes) ──► Pure engine: deterministic verdict + escalation
                                                                              │
                                   Critic model (challenges verdict, cannot change it) ──► expert queue
                                                                              ▼
                              Explainer model (writes memo from verdict + provisions) ──► Citation checker
                                                                              ▼
                                         Report + replay record (inputs, rule ids, KB version)
```

Non-negotiables map: (a) verdict only in the pure engine; (b) citation checker resolves every id
in the versioned KB; (c) models only in reader, explainer, drafter, critic; (d) replay record per
verdict; (e) engine imports no model SDK, enforced today by dependency-cruiser (`ADR-001`).

## 7. Recommendation, first build, and what to validate first

**Build Option B, in the order Phase 1 → 2 → 3, and start with the golden set.**

**Validate first (cheap experiments before committing to the plan), in this order:**

1. **Lawyer throughput test (1 week, ~10 lawyer hours).** Take 5 AI Act articles already in the
   KB; have a model draft rules; the lawyer approves or corrects; record minutes per rule and
   error types. Pass: median under ~60 minutes per rule and no systematic legal misreading.
   If it fails, Option B degrades to Option A (hand-written rules), still viable but slower to scale.
2. **Golden-set pilot (2 weeks, ~15 lawyer hours).** 30 lawyer-written cases, run the current
   engine, measure agreement. This gives the first real accuracy number (nothing measured today).
3. **Change-detector spike (2–3 days, developer).** Poll the SPARQL endpoint for amendments and
   corrigenda of the watched CELEX list, and measure how many days after OJ publication the data
   appears. The first query already finds Reg. 2026/1744.
4. **Willingness-to-pay interviews (5–10 SME owners).** None done; the whole cost model depends
   on price and on whether buyers want a verdict or a lawyer's report.
5. **Insurance and liability check with the lawyer.** What terms and cover a verdict product needs
   in the first target countries.

Build first (next 4–6 weeks):

1. The lawyer-written test set and a scorer (it is also the sales proof).
2. The automatic citation-exists check and the replay record.
3. The Cellar change-detector for the AI Act and the Omnibus, producing a lawyer review task.
4. Only then the rule-drafting assistant for GDPR.

**Do not:**

- Train or host an "EU law model" in year one.
- Use Pile of Law, LegalBench or MultiLegalPile in anything that ships.
- Train on customer or the lawyer's client data.
- Claim "24 languages", "compliant", accuracy numbers you have not measured, or "hallucination-free".
- Pay or take referral fees tied to lawyer mandates.

**What is hype:** "our own legal LLM" (customers cannot tell, regulators will not accept it as a
reason for trust); "fully automated compliance"; "24 languages at launch"; benchmark scores on US
data as proof for EU law.

**What is real:** an official-text-grounded, versioned, replayable rules layer with lawyer approval
and a public accuracy record is hard to copy quickly, cheap to run, and fits the SME buyer.

## Open items I could not verify

- OpenFisca licence text; CCBE Code article numbers (PDF fetch returned HTML); the Omnibus final
  OJ text (relied on the Parliament tracker); CRA main-obligation date; MLEB per-dataset licences;
  CURIA data access; competitors' actual SME prices; all GPU/lawyer/developer rates.

## Source list

- SaulLM: https://arxiv.org/pdf/2403.03883
- EuroLLM-22B: https://arxiv.org/html/2602.05879v1
- Apertus: https://web3.arxiv.org/abs/2509.14233
- Teuken: https://www.iais.fraunhofer.de/en/press-events/press-releases/press-release-241126.html
- MultiLegalPile / LEXTREME: https://arxiv.org/html/2306.02069v3 · https://arxiv.org/html/2301.13126v3
- MultiEURLEX: https://arxiv.org/pdf/2109.00904 · LEMUR: https://arxiv.org/html/2602.09570
- LegalBench: https://arxiv.org/pdf/2308.11462 · Pile of Law: https://huggingface.co/datasets/pile-of-law/pile-of-law
- MLEB: https://arxiv.org/html/2510.19365v1 · LRAGE: https://arxiv.org/abs/2504.01840
- Catala: https://github.com/catalalang/catala · LegalRuleML: https://docs.oasis-open.org/legalruleml/legalruleml-core-spec/v1.0/legalruleml-core-spec-v1.0.html
- Catala from LLMs: https://aclanthology.org/2025.nllp-1.4/ · Deontic logic + LLM: https://arxiv.org/html/2506.08899v3 · Logic programs + LLM: https://arxiv.org/html/2508.21051v2
- Stanford legal RAG: https://hai.stanford.edu/news/ai-trial-legal-models-hallucinate-1-out-6-queries
- EU reuse: https://data.europa.eu/copyright-notice · Cellar endpoint tested: https://publications.europa.eu/resource/celex/32024R1689
- Digital Omnibus: https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai
- EDPB 28/2024: https://edpb.europa.eu/system/files/2024-12/edpb_opinion_202428_ai-models_en.pdf
- BGH IX ZR 89/23: https://www.beck-aktuell.de/daily/meldung/detail/bgh-ixzr89-23-lizenzgebuehren-geblitzt-de-mandatsvermittlung-kanzleien
- CCBE Code 2025: https://www.ccbe.eu/fileadmin/speciality_distribution/public/documents/DEONTOLOGY/DEON_CoC/EN_DEON_CoC_rev_2025.pdf
- CRA / Data Act / PLD dates: https://www.faegredrinker.com/en/insights/publications/2026/9/september-2026-eu-compliance-deadlines-for-connected-product-manufacturers · https://www.mondaq.com/eu-cyber-resilience-acts-new-vulnerability-and-incident-reporting-requirements-for-products-with-digital-elements-entered-into-force/1846666
- Harvey/Legora: https://sacra.com/research/100m-year-harvey-for-the-rest-of-the-world/
