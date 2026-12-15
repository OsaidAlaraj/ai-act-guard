# T-013: the testing side — Azure route, case runner, expert test cases, model comparison

**Type:** Component · **Phase:** Stage A · **Depends on:** T-008, T-009, T-011 (branch base) · **ADR:** cites adr-005

| Started    | Completed |
| ---------- | --------- |
| 2026-12-15 |           |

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

## Outcome
