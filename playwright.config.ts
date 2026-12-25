// Runtime harness (adr-002, T-004): the built app, driven in a real browser.
import { defineConfig } from "@playwright/test";

// A test must never reach the real database: refuse to start when a Neon address is in the environment.
if (process.env.DATABASE_URL) {
  throw new Error("e2e: unset DATABASE_URL first; the harness uses a fresh local database.");
}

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
      // Made-up values for the expert area of the app under test; a fresh database each run.
      BETTER_AUTH_SECRET: "test-only-secret-0123456789-abcdefghijkl",
      BETTER_AUTH_URL: "http://localhost:3100",
      AAG_EXPERT_INVITE_CODE: "test-invite-code",
      AAG_EXPERT_EMAILS: "expert@example.test",
      AAG_DB_DIR: `.data/e2e-${Date.now()}`,
      // Accounts: mail stays in memory (read at /api/account/test-mail) and links point here.
      AAG_MAIL_TEST: "1",
      AAG_SITE_URL: "http://localhost:3100",
    },
    timeout: 180_000,
  },
});
