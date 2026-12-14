// Public API of the database adapter (adr-001).
export * as schema from "./schema";
export { caseStore, MAX_CASES, type Db, type NewCase } from "./cases";
export { openLocalDb } from "./local";
