import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const post = () =>
  POST(new Request("http://localhost/api/account/test-seed", { method: "POST", body: "{}" }));

afterEach(() => vi.unstubAllEnvs());

describe("test-seed guard", () => {
  it("does not exist unless mail is in test mode", async () => {
    // The direction that must hold in production: no test mode, no route.
    for (const env of [
      {},
      { AAG_MAIL_TEST: "1", VERCEL: "1" },
      { AAG_MAIL_TEST: "1", AAG_SITE_URL: "https://keel.example" },
    ]) {
      vi.unstubAllEnvs();
      for (const [k, v] of Object.entries({
        AAG_MAIL_TEST: "",
        VERCEL: "",
        AAG_SITE_URL: "",
        ...env,
      }))
        vi.stubEnv(k, v);
      expect((await post()).status, JSON.stringify(env)).toBe(404);
    }
  });

  it("passes the mode gate in test mode (then needs a session, covered by the e2e spec)", async () => {
    vi.stubEnv("AAG_MAIL_TEST", "1");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("AAG_SITE_URL", "http://localhost:3100");
    // Outside a request there is no cookie store: reaching it proves the 404 gate was passed.
    await expect(post()).rejects.toThrow();
  });
});
