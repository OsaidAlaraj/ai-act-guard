# T-013: the testing side — Azure route, case runner, expert test cases, model comparison

**Type:** Component · **Phase:** Stage A · **Depends on:** T-008, T-009, T-011 (branch base) · **ADR:** cites adr-005

| Started    | Completed |
| ---------- | --------- |
| 2026-12-15 | 2026-12-15 |

## Goal

Experts can write test cases with reference answers, and one command plays every case against each
configured model and compares the outcome. No direct customer effect.

## Acceptance criteria

- **C1** — The gateway reaches an Azure OpenAI deployment from `AZURE_OPENAI_*`; gpt-5 models are
  sent no temperature. · oracle: `packages/gateway/src/index.test.ts`
- **C2** — A test case (link or description, scripted facts, documents, reference answer) is
  validated and a result is compared with its reference. · oracle:
  `packages/engine/src/test-case.test.ts`
- **C3** — `pnpm cases` records questions, answers, verdicts, citations, escalation, time, tokens
  and cost per case and model, and never passes its call cap. · oracle:
  `scripts/case-runner.test.ts`
- **C4** — A signed-in expert writes a test case; it is stored and exported for the runner together
  with corrected assessments. · oracle: `packages/db/src/cases.test.ts`, `e2e/expert.spec.ts`
- **C5** — The invented cases are run on Ollama, Mistral and Azure, and a plain comparison is saved.
  · oracle: `docs/model-comparison.md`

## Blast radius

- **Irreversible sink — paid or external model calls.** Azure OpenAI `gpt-5-mini` (Azure for
  Students credit), Mistral (free-tier key), Ollama (local). Cap: **at most 100 calls per model**
  for this ticket, retries included. The runner counts every attempt and stops at
  `AAG_CASE_CALL_CAP` (default 100); SDK retries are off in the runner. Data sent: invented cases
  only.
- **Outbound fetch:** a case with a `link` is read by the web app's guarded `fetchPage` (no private
  addresses, size and time limits). The invented cases here have none.
- **Schema:** new table `test_cases`, migration `0001_*`, local PGlite only. Nothing runs on Neon.
- **Untrusted input:** descriptions, documents and links in exported cases are data; they reach a
  model only as the user prompt of `readFacts`.
- **Keys:** read into the process environment at run time, never written to the repo or printed.

## Decisions (taken without asking, as the user instructed; reversible)

- Azure is reached through the existing OpenAI SDK on the `/openai/v1` route: no new dependency.
- Reference answers shipped with the invented cases are **drafts written by the assistant, not
  expert-reviewed**, and say so in their `author` field.
- Verdicts come from fixed rules, so models differ only in what they read from the text. The runner
  therefore also shows what would change if the customer accepted every suggestion.

## Evidence

```
$ pnpm cases   (AAG_CASE_MODELS="mistral:mistral-small-2603,azure:gpt-5-mini,ollama:qwen2.5:7b")
mistral:mistral-small-2603  <each of 7 cases>: FAILED AI_APICallError: You need a subscription to access this API.
mistral:mistral-small-2603: 21 of at most 100 calls
azure:gpt-5-mini: 21 of at most 100 calls
ollama:qwen2.5:7b: 21 of at most 100 calls
```

Outside the runner: Azure 3 calls (route check), Mistral 3 calls (all HTTP 402,
`billing_no_api_budget_configured`). Totals: Azure 24, Mistral 24, Ollama 21. Results:
`docs/model-comparison.md`.

Red first: only the runner fix below (`expected [ 'contradiction' ] to deeply equal []`). The other
tests were written with their code, not before it.

## Reviews

- security-reviewer: APPROVE. One comment overstated what the export strips; reworded.
- cubic (PR 13): fixed the testing-side findings. Left as they are: the test-case ceiling is not
  atomic (a few invited experts), and the ADR status wording. Findings on customer-side files were
  passed to the session that owns them.
- correctness-reviewer: the runner counted suggestions about questions never asked as
  contradictions (fixed, with a test); C3 named the wrong test file (fixed).

## Not done

- **C5 is only partly met:** Mistral is not tested, because the account has no API plan switched on.
- A correction of a description-only assessment is not exported: the queued case does not keep the
  description, and keeping it would need the customer screens to say so.
- Reference answers are drafts, not an expert's.
- PDF or Word documents are not read by the runner; a case holds document text.
- A corrected assessment that came only from an uploaded document is not exported (the text is not
  kept).

## Outcome

Before: two hard-coded cases, local models only. After: seven case files with draft reference
answers, expert-written cases, a capped runner over Ollama, Azure and Mistral, and a first
comparison.
