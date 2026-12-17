// Scores the page reader on the hand-written validation set (T-026). Paid or rate-limited model
// calls: a few dozen per run, capped, named in tickets/T-026-reader.md.
//
//   AAG_ENV_FILE=path/to/apps/web/.env.local pnpm exec tsx scripts/read-bench.ts out.json [case-id ...]
//
// AAG_BENCH_CAP (default 120) is the most model calls the run may make, resends included.
import { readFileSync, writeFileSync } from "node:fs";
import {
  configFromEnv,
  createCappedModel,
  createModelGateway,
} from "../packages/gateway/src/index";
import { fetchPage } from "../apps/web/src/server/fetch-page";
import { readPage } from "../apps/web/src/server/read-page";
import { proofOnPage, scoreReading, type Score, type ValidationCase } from "./read-score";

if (process.env.AAG_ENV_FILE) process.loadEnvFile(process.env.AAG_ENV_FILE);
const [out, ...only] = process.argv.slice(2);
if (!out) throw new Error("Give an output file, e.g. read-bench.ts out.json");

const file = JSON.parse(
  readFileSync(new URL("../apps/web/src/server/read-validation.json", import.meta.url), "utf8"),
) as { fetchedOn: string; cases: ValidationCase[] };
const cases = file.cases.filter((c) => only.length === 0 || only.includes(c.id));

const cap = Number(process.env.AAG_BENCH_CAP ?? "120");
const config = configFromEnv(process.env);
const model = createCappedModel(createModelGateway({ ...config, maxRetries: 0 }), {
  cap,
  retries: 2,
  // Gemini's free tier allowed about ten requests a minute.
  pauseMs: config.provider === "gemini" ? 6_500 : 0,
});

const rows: Record<string, unknown>[] = [];
for (const truth of cases) {
  const before = model.used();
  let outcome;
  let stale: string[] = [];
  try {
    if (truth.kind === "url") {
      const page = await fetchPage(truth.url!);
      if (page.ok) {
        const text = `${page.title}\n${page.text}`;
        stale = [...truth.expect, ...truth.maybe]
          .filter((e) => !proofOnPage(e.proof, text))
          .map((e) => e.factId);
      }
    }
    const result = await readPage(
      truth.kind === "url" ? { url: truth.url! } : { description: truth.description! },
      { model, fetch: (url) => fetchPage(url) },
    );
    outcome = {
      status: result.status,
      reason: "reason" in result ? (result.reason as string) : undefined,
      message: "message" in result ? (result as { message?: string }).message : undefined,
      hints: result.status === "ok" ? result.hints : [],
      disagreed: result.status === "ok" ? result.disagreed : [],
      pages: "pages" in result ? (result as { pages?: unknown }).pages : undefined,
    };
  } catch (error) {
    outcome = {
      status: "bench-error",
      reason: String(error).slice(0, 120),
      hints: [],
      disagreed: [],
    };
  }
  const score: Score = scoreReading(truth, outcome as never);
  rows.push({ id: truth.id, outcome, score, stale, calls: model.used() - before });
  console.log(
    `${truth.id.padEnd(40)} ${outcome.status.padEnd(10)} hints ${score.hints} ok ${score.correct.length} wrong ${score.wrong.length} missed ${score.missed.length} extra ${score.extra.length} calls ${model.used() - before}${outcome.reason ? ` reason=${outcome.reason}` : ""}`,
  );
}
writeFileSync(
  out,
  JSON.stringify(
    { fetchedOn: file.fetchedOn, ranOn: new Date().toISOString(), calls: model.used(), rows },
    null,
    2,
  ),
);
console.log(`model calls: ${model.used()} (cap ${cap}); wrote ${out}`);
