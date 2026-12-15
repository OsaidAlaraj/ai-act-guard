import { createServer } from "node:http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

// A page server that never answers, so readings stay in flight until it is closed.
let waiting = 0;
const server = createServer((request, response) => {
  if (request.url === "/robots.txt") response.writeHead(404).end();
  else waiting += 1;
});
let origin = "";

beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  vi.stubEnv("AAG_TEST_PAGE_ORIGIN", origin);
  vi.stubEnv("AAG_MODEL_PROVIDER", "ollama");
  vi.stubEnv("AAG_MODEL_ID", "stand-in:test");
});
afterAll(() => {
  server.close();
  vi.unstubAllEnvs();
});

const post = (body: unknown) =>
  POST(
    new Request("http://x/api/read-page", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

describe("read-page route", () => {
  it("rejects a body with nothing to read", async () => {
    expect((await post({})).status).toBe(400);
  });

  it("turns a fourth reading away while three are running", async () => {
    const running = [1, 2, 3].map(() => post({ url: `${origin}/slow` }));
    await vi.waitFor(() => expect(waiting).toBe(3));
    const fourth = await post({ url: `${origin}/slow` });
    expect(fourth.status).toBe(429);
    expect(await fourth.json()).toEqual({ status: "busy" });
    server.closeAllConnections();
    await Promise.all(running);
  });
});
