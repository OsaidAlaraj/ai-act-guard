# T-021: Gemini as a free model provider

**Type:** Component · **Phase:** Stage A · **Depends on:** T-013 · **ADR:** adr-001

| Started    | Completed |
| ---------- | --------- |
| 2026-12-16 | |

## Goal

Mistral's free plan no longer includes API use (the console asks for pay-as-you-go), so the
deployed tool had no free model. Add `gemini`, Google's Gemini API through its OpenAI-compatible
route, which has a free tier and a key from aistudio.google.com/apikey.

## Acceptance criteria

- **C1** — `AAG_MODEL_PROVIDER=gemini` needs `GEMINI_API_KEY` and fails closed without it, even
  when `OPENAI_API_KEY` is set · oracle: `packages/gateway/src/index.test.ts` "gemini"
- **C2** — The request goes to Google's chat route with the pinned model and the key as a bearer
  token · oracle: same file, "calls Google's chat route…"
- **C3** — An unknown provider is still refused with the full provider list · oracle: same file,
  "rejects an unknown provider"

**Done when:** the oracles are green and `pnpm verify` passes.

## Blast radius

- `packages/gateway/src/index.ts` (a provider and its key), `.env.example`, `scripts/run-cases.ts`
  (a pause for the free tier's rate limit).
- Google may use free-tier prompts to improve its products: the prototype stays on invented data.
- No paid model call is made by this ticket; the key is the user's, set only in the host's
  environment.
