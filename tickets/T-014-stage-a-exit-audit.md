# T-014: Stage A exit audit

**Type:** Phase audit · **Phase:** Stage A

| Started     | Completed |
| ----------- | --------- |
| 2026-12-15  | _open_    |

## Goal

Close Stage A clean before Stage B builds on it. A checkpoint audit of the whole tree on `main`
(`ec4a5aa`), not a diff.

## Precondition

PRs #12, #13, #14 merged; CI green on `main` (verify). Tickets T-007, T-008, T-009, T-011, T-012,
T-013 still carry "Needs review" rows in `WORK-ITEMS.md`: they wait on a lawyer, a paid model, Neon
and Mistral access, so they carry forward (see Carried forward).

## Run (2026-12-15)

| Dimension | How | Result |
| --- | --- | --- |
| Gate | `pnpm verify` | 28 files, 334 tests passed; typecheck, format, architecture (120 modules, no violations) |
| Browser suite | `node scripts/e2e.mjs` | 32 passed (3.8 m) |
| Legal | legal-claims-reviewer, drove 3018 random walks plus every scenario | APPROVE; 0 banned wording in product copy, 0 unresolved citations, dates match post-Omnibus timeline |
| Security | security-reviewer, drove prompt injection, SSRF, secrets, auth, spend cap | APPROVE; two low findings below |
| Mutation | CI job `mutation` on PR #14 head (passed) | not re-run locally |

Not run in this audit: dedicated accessibility and patterns reviewers (axe runs inside the browser
suite and passed), a fresh benchmark run (speed checks recorded in T-012).

## Stage A done-when (PLAN.md, D3)

- Legal knowledge base versioned: legal reviewer found version on every report.
- Both scenarios run link → report: browser suite covers chatbot and hiring.
- Report has every D5 section: legal reviewer built reports for every scenario.
- Expert dashboard works: browser suite (`e2e/expert.spec.ts`).
- Model switch by configuration: gateway providers anthropic, openai, mistral, ollama, Azure route.
- Test runner records results: T-013 case runner with reference comparison.
- Escalation rulebook v1 in place: 0 counter-examples in 3018 runs (legal reviewer).

## Findings

1. **[low] security.** Better Auth's per-IP limit can be skipped when `AAG_TRUSTED_IP_HEADER` is
   unset: `apps/web/src/server/expert.ts:39`. Set the header at deploy.
2. **[low] security.** The public PDF route has no rate limit:
   `apps/web/src/app/api/report/route.ts:11-30`.
3. **[polish] legal.** A citation that does not resolve prints as `title ?? id` labelled "guidance"
   instead of failing (`Report.tsx:18`, `report-pdf.ts:28`). No current rule reaches it.
4. **[polish] legal.** Rule 6-2 ("other high-risk area") returns "can't tell yet" naming no fact; it
   escalates to a lawyer.

Disposition: awaiting the owner.

## Carried forward

Lawyer check of the legal reading and next-step wording; Neon and Vercel setup; Mistral API plan;
reference answers by an expert; model cost per assessment; ADR-005 confirmation.

## Outcome

Negative control: `node scripts/e2e.mjs --negative-control` printed "negative control: red on the planted word". Dispositions of findings 1-4: pending the owner.
