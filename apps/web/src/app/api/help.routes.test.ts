// Every help route, found from the route files themselves, refuses another site, a body of the
// wrong kind, and a caller with no session, before any other work. A new route joins by existing.
import { describe, expect, it, vi } from "vitest";

// No cookies and no expert session: nobody is signed in.
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
  headers: async () => new Headers(),
}));

const routes = import.meta.glob<Record<string, unknown>>("./{help,expert-help}/**/route.ts");
const names = Object.keys(routes);
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
const CHANGING = METHODS.filter((m) => m !== "GET");
const context = { params: Promise.resolve({ id: "x", fileId: "y" }) };

type Handler = (r: Request, c: unknown) => Promise<Response>;
const call = (
  handler: Handler,
  method: string,
  headers: Record<string, string>,
  body: BodyInit | null = "{}",
) =>
  handler(
    new Request("http://x/api", {
      method,
      headers,
      body: method === "GET" || method === "DELETE" ? null : body,
    }),
    context,
  );

describe("the help routes", () => {
  it("exist for both parties", () => {
    expect(names.length).toBeGreaterThanOrEqual(8);
    expect(names.some((f) => f.startsWith("./help/"))).toBe(true);
    expect(names.some((f) => f.startsWith("./expert-help/"))).toBe(true);
  });

  for (const name of names) {
    describe(name, () => {
      it("refuses every kind of request from another site, whatever the body type", async () => {
        const mod = await routes[name]!();
        for (const method of CHANGING.filter((m) => typeof mod[m] === "function")) {
          for (const site of ["cross-site", "same-site"]) {
            for (const type of [
              "application/json",
              "application/pdf",
              "application/octet-stream",
              "",
            ]) {
              const headers: Record<string, string> = { "sec-fetch-site": site };
              if (type) headers["content-type"] = type;
              const status = (await call(mod[method] as Handler, method, headers)).status;
              expect(status, `${method} ${site} ${type || "(no type)"}`).toBe(403);
            }
          }
          // No Sec-Fetch-Site at all: an Origin from elsewhere is still refused.
          const noHeader = await call(mod[method] as Handler, method, {
            origin: "http://evil.test",
            "content-type": "application/json",
          });
          expect(noHeader.status).toBe(403);
        }
      });

      it("refuses a form-style body from its own site", async () => {
        const mod = await routes[name]!();
        for (const method of CHANGING.filter((m) => typeof mod[m] === "function")) {
          if (method === "DELETE") continue; // carries no body, so no type to check
          const out = await call(mod[method] as Handler, method, {
            "sec-fetch-site": "same-origin",
            "content-type": "text/plain",
          });
          expect([403, 415]).toContain(out.status);
        }
      });

      it("answers 401 to every method when nobody is signed in", async () => {
        const mod = await routes[name]!();
        const exported = METHODS.filter((m) => typeof mod[m] === "function");
        expect(exported.length).toBeGreaterThan(0);
        for (const method of exported) {
          const type =
            name.includes("/files") && method === "POST"
              ? "application/octet-stream"
              : "application/json";
          const out = await call(mod[method] as Handler, method, {
            "sec-fetch-site": "same-origin",
            "content-type": type,
            ...(name.includes("/files") ? { "x-file-name": "a.pdf" } : {}),
          });
          expect(out.status, `${method} with no session`).toBe(401);
        }
      });
    });
  }
});
