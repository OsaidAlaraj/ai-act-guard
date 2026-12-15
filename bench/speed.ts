// Performance budgets (adr-001) that need no model: the next question after a confirmed answer
// (p95, 4 s) and making the PDF (5 s). Every scenario is driven through the built app.
// Run after `pnpm build`. Model cost per assessment needs a paid model and is not measured here.
import { chromium, expect } from "@playwright/test";
import { spawn, spawnSync } from "node:child_process";
import { FULL_SCENARIOS, runFull } from "../packages/engine/src/index";
import { answerOne, begin, sheet } from "../e2e/answering";

const PORT = 3101;
const url = `http://localhost:${PORT}`;
const server = spawn(`pnpm --filter @aag/web exec next start -p ${PORT}`, {
  shell: true,
  stdio: "ignore",
});
const stop = () =>
  process.platform === "win32"
    ? spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"])
    : server.kill();

const p95 = (times: number[]) =>
  times.sort((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1] ?? Number.NaN;
const worst = (times: number[]) => Math.max(...times);

async function run() {
  const up = () =>
    fetch(url).then(
      (r) => r.ok,
      () => false,
    );
  for (let i = 0; i < 60 && !(await up()); i += 1) await new Promise((r) => setTimeout(r, 500));

  if (!(await up())) throw new Error(`The app did not start on port ${PORT}`);

  const browser = await chromium.launch({ channel: "chrome" });
  const questions: number[] = [];
  const pdfs: number[] = [];
  for (const { facts } of FULL_SCENARIOS) {
    const page = await browser.newPage({ baseURL: url });
    await page.goto("/");
    await begin(page);
    const check = page.getByRole("heading", { name: "Check your answers" });
    await expect(sheet(page).or(check).first()).toBeVisible();
    while (!(await check.isVisible())) {
      // Includes ticking the answer, so the figure is an upper bound.
      const from = performance.now();
      await answerOne(page, facts);
      await expect(sheet(page).or(check).first()).toBeVisible();
      questions.push(performance.now() - from);
    }
    await page.close();

    const order = runFull(facts).questionsAsked;
    const started = performance.now();
    const response = await fetch(`${url}/api/report`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        started: true,
        company: "Northstar Support Ltd",
        tool: "Support Assistant",
        order,
        answers: facts,
      }),
    });
    const bytes = (await response.arrayBuffer()).byteLength;
    if (!response.ok || bytes < 1_000) throw new Error(`No PDF: ${response.status}`);
    pdfs.push(performance.now() - started);
  }
  await browser.close();

  console.log(
    `next question: p95 ${Math.round(p95(questions))} ms over ${questions.length} (budget 4000)`,
  );
  console.log(`PDF: worst ${Math.round(worst(pdfs))} ms over ${pdfs.length} (budget 5000)`);
  return p95(questions) <= 4_000 && worst(pdfs) <= 5_000;
}

void run()
  .catch((error: unknown) => {
    console.error(error);
    return false;
  })
  .then((ok) => {
    stop();
    process.exit(ok ? 0 : 1);
  });
