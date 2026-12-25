// Public API of the hexagonal core (adr-001). Other packages import only from here.
export type {
  LegalKnowledgePort,
  CancelSignal,
  ModelPort,
  ModelRequest,
  ModelResponse,
  ModelUsage,
  Provision,
} from "./ports";
export {
  BANNED_WORDING,
  LEGAL_TEST_STEPS,
  findBannedWording,
  maskBannedWording,
  type LegalTestStep,
  type Role,
  type StepVerdict,
} from "./legal-test";
export { FACTS, type Answers, type Fact, type FactOption } from "./facts";
export {
  RULES,
  evaluateRules,
  resultKey,
  type ObligationResult,
  type Rule,
  type RuleId,
} from "./rules";
export {
  InvalidAnswerError,
  STEP_STATUS,
  nextStep,
  type AssessmentResult,
  type NextStep,
  type StepResult,
} from "./assessment";
export { UnscriptedQuestionError, runScripted, type ScriptedRun } from "./runner";
export { SCENARIOS, type Scenario } from "./scenarios";
export { createInMemoryKnowledge } from "./knowledge/in-memory";
export { LEGAL_CONTENT_VERSION, PROVISIONS_2026_11 } from "./knowledge/aia-2026-11";
export { confidenceFor, type Confidence, type ConfidenceInput } from "./confidence";
export {
  ESCALATION_RULES,
  RULEBOOK_VERSION,
  reviewAssessment,
  type EscalationInput,
  type EscalationRule,
  type Finding,
  type FiredRule,
  type Review,
  type ReviewContext,
  type ReviewLevel,
} from "./escalation";
export { EXTRACTION_RUNS, compareExtractions, type ExtractionComparison } from "./extraction";
export { FULL_FACTS } from "./full/facts";
export {
  FULL_RULES,
  evaluateFullRules,
  type AppliesTo,
  type FullObligation,
  type FullRule,
  type FullRuleId,
} from "./full/rules";
export {
  nextFullStep,
  runFull,
  type FullAssessmentResult,
  type FullRun,
  type Memo,
  type MemoFact,
  type NextFullStep,
} from "./full/assessment";
export { FULL_SCENARIOS, type FullScenario } from "./full/scenarios";
export {
  NOT_READ_FROM_A_PAGE,
  PAGE_FACTS,
  PAGE_TEXT_LIMIT,
  readFacts,
  type Hint,
  type PageReading,
} from "./reading";
export { pickPages, type PageCandidate, type PickOptions } from "./pages";
export {
  REPORT_SECTIONS,
  buildReport,
  type Block,
  type ReportInput,
  type ReportSection,
  type SectionId,
} from "./report";
export {
  EXPECTED_ROLES,
  FINDING_VERDICTS,
  InvalidTestCaseError,
  REVIEW_LEVELS,
  compareWithReference,
  parseTestCase,
  playCase,
  type Comparison,
  type FindingVerdict,
  type Played,
  type ReferenceAnswer,
  type TestCase,
} from "./test-case";
export {
  DUE_MAX,
  DUE_MIN,
  NOTE_MAX,
  OWNER_MAX,
  TODO_STATUSES,
  isDefaultTodo,
  isOverdue,
  parseTodoValues,
  summarizeTodos,
  todoKeys,
  type ParsedTodo,
  type TodoStatus,
  type TodoSummary,
  type TodoValues,
} from "./tracker";
