// Runtime harness (adr-002, T-004): the built app, driven in a real browser.
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  retries: 0,
  reporter: "line",
  use: { baseURL: "http://localhost:3100", channel: "chrome" },
  webServer: {
    command: "pnpm build && pnpm --filter @aag/web exec next start -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    // The page reader runs for real against a stand-in model and page served by the test.
    env: {
      AAG_MODEL_PROVIDER: "ollama",
      AAG_MODEL_ID: "stand-in:test",
      OLLAMA_BASE_URL: "http://127.0.0.1:3102/v1",
      AAG_TEST_PAGE_ORIGIN: "http://127.0.0.1:3102",
    },
    timeout: 180_000,
  },
});
