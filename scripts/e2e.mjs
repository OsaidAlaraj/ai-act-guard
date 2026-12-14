// Runs the Playwright harness. --twice: two runs must both pass. --negative-control: a planted
// fault in the rendered page must turn the run red, or the harness proves nothing.
import { spawnSync } from "node:child_process";

const run = (env = {}) =>
  spawnSync("pnpm exec playwright test", {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, ...env },
  }).status;

if (process.argv.includes("--negative-control")) {
  // Red is not enough: a busy port or a broken build is red too. The planted word must be why.
  const { status, stdout } = spawnSync("pnpm exec playwright test", {
    shell: true,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, E2E_NEGATIVE: "1" },
  });
  const caught = status !== 0 && stdout.includes('● Applie"');
  if (!caught) console.log(stdout.slice(-3000));
  console.log(caught ? "negative control: red on the planted word" : "NEGATIVE CONTROL FAILED");
  process.exit(caught ? 0 : 1);
}
const times = process.argv.includes("--twice") ? 2 : 1;
for (let i = 0; i < times; i += 1) {
  const status = run();
  if (status !== 0) process.exit(status ?? 1);
}
