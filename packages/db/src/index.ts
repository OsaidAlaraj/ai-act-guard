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
export {
  INVITE_DAYS,
  MAX_IMAGE_BYTES,
  MAX_IMAGES,
  MAX_MESSAGES,
  messageStore,
  type SiteEditAction,
  siteStore,
  staffStore,
  type Role,
} from "./site";
export {
  customerStore,
  MAX_CUSTOMERS,
  MAX_SAVED_PER_CUSTOMER,
  MAX_TOOLS_PER_CUSTOMER,
  type NewSavedReport,
} from "./customers";
export {
  HELP_LIMITS,
  HELP_STATUSES,
  helpStore,
  type HelpLimits,
  type HelpStatus,
  type NewHelpCase,
  type NewHelpFile,
} from "./help";
export { noticeStore, type NoticeClaim } from "./notices";
export { todoStore, type StoredTodo } from "./todos";
export { connectRemoteDb, tableCounts } from "./inspect";
