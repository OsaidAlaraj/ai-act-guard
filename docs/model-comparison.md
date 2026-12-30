# Model comparison, 15 December 2026

Seven invented cases (`scripts/cases/`), played by `pnpm cases`. Each model that answers reads each
case's text three times and suggests answers. A scripted customer then answers the questions, and fixed rules
give the result. **No model decides a result.** A model changes only what is suggested and whether
the case goes to an expert.

## Short answer

- **Mistral could not be tested.** The account refuses every request: "You need a subscription to
  access this API" (`billing_no_api_budget_configured`). The key is accepted for listing models,
  but no plan is switched on. Turn on a plan in the Mistral console and run again.
- **`gpt-5-mini` (Azure) sent all 7 cases to a lawyer.** In 6 of them its three readings did not
  agree with each other. It cannot be set to temperature 0, so some variation is expected.
- **`qwen2.5:7b` (on this computer) gave the same reading all three times**, and 2 of 7 cases went
  through without an expert. But twice it suggested the tool uses **no** AI when it does. A customer
  who accepted that would be told the law does not reach them. The app caught both as a
  contradiction and sent them to a lawyer.
- **Neither is good enough yet.** Azure escalates too much to be useful as it is; the local model's
  mistakes are more dangerous.

## Numbers

|                                       | Azure `gpt-5-mini`                    | Ollama `qwen2.5:7b` | Mistral small |
| ------------------------------------- | ------------------------------------- | ------------------- | ------------- |
| Cases completed                       | 7 of 7                                | 7 of 7              | 0 of 7        |
| Suggestions made                      | 23                                    | 28                  | —             |
| Wrong (on questions asked)            | 2                                     | 2                   | —             |
| Facts the three readings disagreed on | 8                                     | 0                   | —             |
| Cases sent to an expert               | 7                                     | 5                   | —             |
| Differs from the reference answer     | 2 (both sent to a lawyer for no need) | 0                   | —             |
| Average time per case                 | 34 s                                  | 34 s                | —             |
| Cost of the run                       | about $0.07 (list price)              | $0                  | $0            |

Calls used for this ticket, against a cap of 100 per model: Azure 24, Mistral 24 (all refused),
Ollama 21.

## What the numbers do not show

- The reference answers are **drafts written by the assistant** from the engine's own scripted
  scenarios. "0 differences" means nothing moved, not that the law was read correctly. An expert
  needs to write or check them in the dashboard.
- Seven cases and one run are far too few to choose a model. Stage B (about 20 cases) is for that.
- Cost uses public list prices (`scripts/prices.json`), not a bill. The Azure calls are paid from
  the student credit.

## To run it again

```
pnpm cases
AAG_CASE_MODELS="ollama:qwen2.5:7b,azure:gpt-5-mini" pnpm cases
AAG_CASE_FILES=expert-cases.json pnpm cases
```

Provider keys, where needed, must be in the environment. The full record of each run is written to `reports/cases/`
(not committed). `expert-cases.json` is the download from the expert dashboard.
