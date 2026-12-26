import { openLocalDb } from "@aag/db";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

(globalThis as { aagDb?: unknown }).aagDb = openLocalDb();

const SECRET = "a-secret-of-enough-length";
const get = (authorization?: string) =>
  GET(
    new Request("http://localhost/api/cron/law-notices", {
      headers: authorization ? { authorization } : {},
    }),
  );

afterEach(() => vi.unstubAllEnvs());

describe("the law-notice trigger", () => {
  it("does not exist without a secret", async () => {
    for (const secret of ["", "short"]) {
      vi.stubEnv("CRON_SECRET", secret);
      expect((await get(`Bearer ${secret}`)).status).toBe(404);
    }
  });

  it("refuses anyone without the secret and runs for the one with it", async () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    vi.stubEnv("AAG_MAIL_TEST", "1");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("AAG_SITE_URL", "http://localhost:3100");
    for (const wrong of [undefined, SECRET, "Bearer ", `Bearer ${SECRET}x`, "Bearer wrong"]) {
      expect((await get(wrong)).status, String(wrong)).toBe(401);
    }
    const response = await get(`Bearer ${SECRET}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ sent: 0, failed: 0, capped: false });
  });
});
