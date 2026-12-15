# T-009: database and expert dashboard

Stage A, Phase 5 (plan `2026-12-14-stage-a.md`).

- An assessment that needs an expert is stored and queued (lawyer cases first). "Talk to an
  expert" queues any other one.
- Invite-only sign-in (Better Auth). The area stays closed until a secret, an invite code and the
  invited addresses are set.
- Case view: why it was sent, the legal test step by step, an AI-written description on request,
  and the expert's reference answer (D15).
- Local database (PGlite). Verdicts are worked out again on the server, never taken in.

## Blast radius

Migration `packages/db/migrations/0000_*` creates new tables only. Nothing runs against Neon.

## Privacy

Company name, tool name, answers and any suggestion quotes are stored for escalated cases; the
start screen, the result and the report say so.

## Not done

- Neon and Vercel (need sign-ups). The queue is sorted by rules, not by a model.
- The queue stops at 500.

## Security review

Two findings, fixed: one caller could fill the queue (now 30 new cases an hour per caller), and the
sign-in limit could be skipped by changing a header (now also 10 attempts per address a quarter
hour). Residual: without `AAG_TRUSTED_IP_HEADER` all callers share the case limit, so set it at
deploy time; someone can lock an expert's address for 15 minutes.

```
$ pnpm verify
Tests  231 passed (231)
$ node scripts/e2e.mjs
27 passed
```
