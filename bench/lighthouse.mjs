// Performance budget (adr-001): Lighthouse performance of the built app must be 90 or more.
// Run after `pnpm build`. The entry page is the only URL; questions and result render on it.
import { spawn, spawnSync } from "node:child_process";

const PORT = 3101;
const url = `http://localhost:${PORT}/`;
const server = spawn(`pnpm --filter @aag/web exec next start -p ${PORT}`, {
  shell: true,
  stdio: "ignore",
});
const stop = () =>
  process.platform === "win32"
    ? spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"])
    : server.kill();

for (let i = 0; i < 60; i += 1) {
  if (
    await fetch(url).then(
      (r) => r.ok,
      () => false,
    )
  )
    break;
  await new Promise((r) => setTimeout(r, 500));
}
// One run swings by several points on a busy machine, so the median of three is judged.
const runs = [1, 2, 3].map(() => {
  const run = spawnSync(
    `pnpm dlx lighthouse@12 ${url} --only-categories=performance --output=json --quiet --chrome-flags=--headless=new`,
    { shell: true, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 240_000 },
  );
  const report = JSON.parse(run.stdout.slice(run.stdout.indexOf("{")));
  const value = (id) => report.audits[id].displayValue;
  return {
    score: Math.round(report.categories.performance.score * 100),
    text: `LCP ${value("largest-contentful-paint")} · TBT ${value("total-blocking-time")} · CLS ${value("cumulative-layout-shift")}`,
  };
});
stop();
for (const r of runs) console.log(`performance ${r.score} · ${r.text}`);
const median = runs.map((r) => r.score).sort((x, y) => x - y)[1];
console.log(`median ${median} (budget 90)`);
process.exit(median >= 90 ? 0 : 1);
