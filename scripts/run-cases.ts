// The test runner (D15): invented cases against each configured model. Records the facts read,
// the questions asked, verdicts, citations, time and tokens. Verdicts come from the rules, so a
// model changes only what is suggested; the runner shows exactly that.
//
//   pnpm cases                      (AAG_CASE_MODELS, default: ollama:qwen2.5:7b)
//   AAG_CASE_MODELS="ollama:qwen2.5:7b,ollama:llama3.2:3b" pnpm cases
import { mkdirSync, writeFileSync } from "node:fs";
import {
  FULL_SCENARIOS,
  LEGAL_CONTENT_VERSION,
  readFacts,
  runFull,
  type ModelPort,
} from "../packages/engine/src/index";
import { configFromEnv, createModelGateway } from "../packages/gateway/src/index";

/** Invented descriptions, each paired with the scripted customer who answers the questions. */
const CASES = [
  {
    id: "chatbot",
    scenario: "H7",
    description:
      "Northstar Reply is an AI assistant for online shops. It writes a new answer to each customer question using a large language model. Customers chat with it directly on the shop website.",
  },
  {
    id: "hiring",
    scenario: "H2",
    description:
      "TalentRank is software we sell to employers. A machine learning model trained on past hiring decisions scores and ranks job applicants for recruiters. Only the hiring team uses it.",
  },
] as const;

function modelFor(name: string) {
  const at = name.indexOf(":");
  return createModelGateway(
    configFromEnv({
      ...process.env,
      AAG_MODEL_PROVIDER: name.slice(0, at),
      AAG_MODEL_ID: name.slice(at + 1),
    }),
  );
}

async function runCase(model: ModelPort, entry: (typeof CASES)[number]) {
  const scenario = FULL_SCENARIOS.find((s) => s.id === entry.scenario);
  if (!scenario) throw new Error(`No scenario ${entry.scenario}`);
  const usage = { inputTokens: 0, outputTokens: 0 };
  const counted: ModelPort = {
    async complete(request) {
      const response = await model.complete(request);
      usage.inputTokens += response.usage.inputTokens;
      usage.outputTokens += response.usage.outputTokens;
      return response;
    },
  };
  const started = Date.now();
  const read = await readFacts(counted, entry.description);
  const { questionsAsked, result } = runFull(scenario.facts);
  return {
    case: entry.id,
    milliseconds: Date.now() - started,
    usage,
    suggested: read.hints,
    disagreed: read.disagreed,
    // Suggestions the scripted customer answers differently, among the questions they are asked.
    wrong: read.hints
      .filter((h) => questionsAsked.includes(h.factId) && scenario.facts[h.factId] !== h.value)
      .map((h) => h.factId),
    questionsAsked,
    answers: Object.fromEntries(questionsAsked.map((id) => [id, scenario.facts[id]])),
    review: result.review.level,
    verdicts: result.obligations.map((o) => ({
      rule: o.ruleId,
      verdict: o.verdict,
      citations: o.citations,
    })),
  };
}

const models = (process.env.AAG_CASE_MODELS ?? "ollama:qwen2.5:7b").split(",").map((m) => m.trim());
const runs = [];
for (const name of models) {
  for (const entry of CASES) {
    try {
      const run = await runCase(modelFor(name), entry);
      runs.push({ model: name, ...run });
      console.log(
        `${name}  ${entry.id}: ${run.suggested.length} suggested, ${run.wrong.length} wrong, ${run.disagreed.length} unstable, ${Math.round(run.milliseconds / 1000)} s`,
      );
    } catch (error) {
      runs.push({ model: name, case: entry.id, error: String(error) });
      console.log(`${name}  ${entry.id}: FAILED ${String(error).slice(0, 200)}`);
    }
  }
}

mkdirSync("reports/cases", { recursive: true });
const file = `reports/cases/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(file, JSON.stringify({ legalContentVersion: LEGAL_CONTENT_VERSION, runs }, null, 2));
console.log(`Saved ${file}`);
process.exitCode = runs.some((run) => "error" in run) ? 1 : 0;
