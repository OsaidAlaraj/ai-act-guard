// Public API of the database adapter (adr-001).
export * as schema from "./schema";
export {
  caseStore,
  expertStore,
  testCaseStore,
  MAX_CASES,
  MAX_TEST_CASES,
  type Db,
  type NewCase,
} from "./cases";
export { openLocalDb } from "./local";
export { openDb, databaseKind, type DatabaseSettings } from "./open";
export { logStore, MAX_LOG, type NewAssessment } from "./log";
