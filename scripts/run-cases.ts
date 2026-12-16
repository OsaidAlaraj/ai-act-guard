// The test runner (D15): plays cases against each configured model. Verdicts come from the rules,
// so a model changes only what is read from the text and what is sent to an expert.
//
//   pnpm cases                      (AAG_CASE_MODELS, default: ollama:qwen2.5:7b)
//   AAG_CASE_MODELS="ollama:qwen2.5:7b,mistral:mistral-small-2603,azure:gpt-5-mini" pnpm cases
//   AAG_CASE_FILES=export.json pnpm cases     (cases exported from the expert dashboard)
//
// AAG_CASE_CALL_CAP (default 100) is the most calls each model may get, resends included.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { LEGAL_CONTENT_VERSION, parseTestCase } from "../packages/engine/src/index";
import {
  configFromEnv,
  createCappedModel,
  createModelGateway,
} from "../packages/gateway/src/index";
import { fetchPage } from "../apps/web/src/server/fetch-page";
import { runCase, type Price } from "./case-runner";

/** List prices, for comparison only: Ollama runs here, and free tiers or credit may pay. */
const PRICES: Readonly<Record<string, Price>> = JSON.parse(
  readFileSync(new URL("./prices.json", import.meta.url), "utf8"),
).usdPerMillionTokens;

const folder = new URL("./cases/", import.meta.url);
const files = [
  ...readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => new URL(name, folder)),
  ...(process.env.AAG_CASE_FILES ?? "").split(",").filter(Boolean),
];
const cases = files.flatMap((file) =>
  [JSON.parse(readFileSync(file, "utf8"))].flat().map(parseTestCase),
);

const capSetting = process.env.AAG_CASE_CALL_CAP ?? "100";
// A setting that is not a whole number allows no calls, never unlimited ones.
const cap = /^\d+$/.test(capSetting) ? Number(capSetting) : 0;

function modelFor(name: string) {
  const at = name.indexOf(":");
  const provider = name.slice(0, at);
  const config = configFromEnv({
    ...process.env,
    AAG_MODEL_PROVIDER: provider,
    AAG_MODEL_ID: name.slice(at + 1),
  });
  return createCappedModel(createModelGateway({ ...config, maxRetries: 0 }), {
    cap,
    retries: provider === "ollama" ? 0 : 2,
    // Mistral's free tier allowed about one request a second; Gemini's allows about ten a minute.
    pauseMs: provider === "mistral" ? 1_500 : provider === "gemini" ? 6_500 : 0,
  });
}

const models = (process.env.AAG_CASE_MODELS ?? "ollama:qwen2.5:7b").split(",").map((m) => m.trim());
const runs = [];
const calls: Record<string, number> = {};
for (const name of models) {
  let model: ReturnType<typeof modelFor>;
  try {
    model = modelFor(name);
  } catch (error) {
    runs.push({ model: name, error: (error as Error).message });
    console.log(`${name}: not set up: ${(error as Error).message}`);
    continue;
  }
  for (const entry of cases) {
    try {
      const run = await runCase(model, entry, fetchPage, PRICES[name]);
      runs.push({ model: name, ...run });
      console.log(
        `${name}  ${entry.id}: ${run.suggested.length} suggested, ${run.wrong.length} wrong, ${run.disagreed.length} unstable, review ${run.review}, ${run.reference?.differences.length ?? "-"} differences, ${Math.round(run.milliseconds / 1000)} s`,
      );
    } catch (error) {
      runs.push({ model: name, case: entry.id, error: String(error).slice(0, 500) });
      console.log(`${name}  ${entry.id}: FAILED ${String(error).slice(0, 200)}`);
    }
  }
  calls[name] = model.used();
  console.log(`${name}: ${model.used()} of at most ${cap} calls`);
}

mkdirSync("reports/cases", { recursive: true });
const file = `reports/cases/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(
  file,
  JSON.stringify({ legalContentVersion: LEGAL_CONTENT_VERSION, calls, runs }, null, 2),
);
console.log(`Saved ${file}`);
process.exitCode = runs.some((run) => "error" in run) ? 1 : 0;
