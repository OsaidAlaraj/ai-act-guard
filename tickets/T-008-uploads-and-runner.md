# T-008: document upload and the test runner

Stage A, Phase 6 (plan `2026-12-14-stage-a.md`).

## Upload

- A PDF or Word file can be attached next to the link or description. Only its text is used, as
  untrusted page text for suggestions.
- Type taken from the file's bytes; 2 MB in, 8 MB unpacked, 50 PDF pages; the file is not stored.

## Test runner (D15)

`pnpm cases` plays invented cases against each model in `AAG_CASE_MODELS` and writes a JSON record
(questions, verdicts, citations, time, tokens) under `reports/cases/`.

Run on 2026-12-14, two cases, local models:

| Model | Suggestions | Wrong | Unstable | Time |
| ----- | ----------- | ----- | -------- | ---- |
| ollama:qwen2.5:7b | 3 and 5 | 0 | 0 | 42 s, 29 s |
| ollama:llama3.2:3b | 0 and 0 | 0 | 0 | 24 s, 7 s |

`llama3.2:3b` suggests nothing, so it is not usable for reading. "Wrong" counts only suggestions for
questions the scripted customer is asked.

## Not done

- Paid models are not run: no API key, and no ticket names the spend.

## Review

security-reviewer: a 291 KB PDF could use about 1 GB and run for minutes. PDFs are now parsed in a
worker with a heap limit, an 8 s deadline and cancellation; the same file now peaks near 310 MB and
is refused in under 6 s. Three such uploads at once can still take about 1 GB together.

```
$ pnpm verify
Tests  225 passed (225)
$ node scripts/e2e.mjs
25 passed
```
