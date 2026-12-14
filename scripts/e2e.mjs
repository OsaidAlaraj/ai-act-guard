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
  const status = run({ E2E_NEGATIVE: "1" });
  console.log(
    status === 0 ? "NEGATIVE CONTROL FAILED: stayed green" : "negative control: red, good",
  );
  process.exit(status === 0 ? 1 : 0);
}
const times = process.argv.includes("--twice") ? 2 : 1;
for (let i = 0; i < times; i += 1) {
  const status = run();
  if (status !== 0) process.exit(status ?? 1);
}
