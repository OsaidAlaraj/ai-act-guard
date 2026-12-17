# T-028: Engine and reader fixes from the 17 December review

Type: Bug · Branch: `claude/t-028-engine-reader-6ecbda` · Notes: `keel-review/REVIEW-NOTES.md`

## Scope

R1–R7, G1, J3 (report statement), J5, W1 (messages), M1, M2; added later at the user's request:
J1 (ADR-005 amended, rulebook 2), J13, G2.

Consequences and reproductions are the review notes of the same ids. Regression tests are marked
`(T-028)` or sit beside the behaviour they replace in the engine and server test files.

## Evidence

- Red before the fix: `pnpm test` → `Failed Tests 27`.
- Green after: `pnpm test` → `Test Files 41 passed (41)`, `Tests 464 passed (464)`.
- J1, J13, G2 and two review findings: red `Failed Tests 14`, then green.
- security-reviewer: 1 finding (withheld quote hid the evidence), closed by masking the word.
- legal-claims-reviewer: 1 finding (log also stores quoted words), closed in the statement.

## Left open

- G1: "used today" on Team and system; the cap value on the host (`AAG_MODEL_CALL_CAP`, default 60 a day).
- R4: a matching text is still dropped whole, not sentence by sentence.
- M1: `value` is one enum for all questions, not one per question; the screen does not yet send the tool name.
- J3 FAQ sentence, W1 button on the notice screen: `apps/web/src/site`, `apps/web/src/components`.
