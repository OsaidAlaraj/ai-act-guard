# ADR-007: A saved report keeps a snapshot of what its verdicts rested on

**Status:** Accepted · **Date:** 2026-12-25

## Context

A customer saves a report; later the legal content (provision text, dates) or the engine's rules
change. The report must say, per saved report, whether that touches it and why (T-051). The engine
ships one knowledge base, so the old text is not available to compare with, and a version string
alone says neither whether a given report is touched nor why.

## Decision

`saved_reports.rule_snapshot` holds JSON (`Snapshot`, `packages/engine/src/changes.ts`): the
`version`; per counted rule its verdict, name, own `appliesFrom` and cited provision ids; per cited
provision (the scope row's included) a hash of its text, title, date and binding flag. The server
builds it from the engine's own result at save time (`savedReportFrom`); a client never supplies it.
`changesSince(snapshot, answers)` works today's answers out again and compares; the rule set is read
from `evaluateFullRules` and the snapshot, never typed. A row with no parsable snapshot (empty, broken,
older than this ADR) is "untracked": never called unchanged.

## Consequences

- Format is a contract: a change to `Snapshot` keeps `parseSnapshot` reading old rows, or the old rows
  become "untracked" (safe, and the customer can check again).
- The snapshot detects change; it does not store old law text, so the notice says that wording changed,
  not what it said before. Dates are shown from and to.
- Our own corrections inside one version are detected too, so the notice says "our legal content".
- Rows pending in `customer_links.pending_report` issued before this ADR carry no snapshot: untracked.

## Alternatives considered

- Version string only: flags every report on every bump, no reason given.
- Full provision text per report: a copy of the law in every row (~100 KB each).
- Keep every old knowledge base in the engine: a second source of truth.
