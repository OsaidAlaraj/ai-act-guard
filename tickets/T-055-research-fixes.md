# T-055: Fixes from the 2026-12-25 legal research

**Type:** Component · **Phase:** Stage B · **Depends on:** T-052 (branched from it) · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-25 |           |

## Goal

A customer is no longer told a tool is not high-risk when a narrow question or an unplaced
emotion-recognition answer caused it.

## Acceptance criteria

- **C1** — the safety component question follows Article 3(14) (`AIA-Art3-14`, added from the
  consolidated text 02024R1689-20260727) · oracle: `packages/engine/src/full/research-fixes.test.ts`
- **C2** — those acting for a public body are counted in the two public-body choices · same file
- **C3** — emotion recognition or biometric sorting with no Annex III area gives "Can’t tell yet"
  and lawyer review (`AIA-AnnexIII-1`) · same file

## Not done, needs the lawyer or rulebook owner

Fine tier for Article 49(3); Article 49(3) date note; serious-incident wording (needs
`AIA-Art3-49`); escalation of a contradiction about a high-risk fact; the open questions.
