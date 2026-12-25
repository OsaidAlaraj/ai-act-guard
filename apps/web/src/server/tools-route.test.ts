import {
  customerStore,
  MAX_SAVED_PER_CUSTOMER,
  MAX_TOOLS_PER_CUSTOMER,
  openLocalDb,
} from "@aag/db";
import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { DELETE, PATCH } from "../app/api/account/tools/[id]/route";
import { POST as save } from "../app/api/account/save/route";
import { POST as create } from "../app/api/account/tools/route";
import { hashToken } from "./account-tokens";
import { database } from "./expert";

// The app keeps one database per process; the test gives it one in memory, never a folder.
(globalThis as { aagDb?: unknown }).aagDb = openLocalDb();

// Which browser is asking: the session cookie the test sets before each call.
let cookie = "";
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "keel_account" && cookie ? { value: cookie } : undefined),
  }),
}));

const signedIn = new Map<string, Awaited<ReturnType<typeof open>>>();
const signIn = async (id: string, email: string) =>
  signedIn.get(id) ?? signedIn.set(id, await open(id, email)).get(id)!;

async function open(id: string, email: string) {
  const store = customerStore(await database());
  const customer = (await store.upsert(id, email))!;
  await store.addLink(customer.id, `link-${id}`, new Date(Date.now() + 60_000));
  await store.useLink(`link-${id}`);
  await store.startSession(customer.id, hashToken(`session-${id}`), new Date(Date.now() + 60_000));
  return { customer, token: `session-${id}`, store };
}

const send = (
  handler: (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>,
  method: string,
  body?: string,
  headers: Record<string, string> = {},
  id = "none",
) =>
  handler(
    new Request("http://x/api/account/tools", {
      method,
      headers: { "content-type": "application/json", ...headers },
      ...(body === undefined ? {} : { body }),
    }),
    { params: Promise.resolve({ id }) },
  );

beforeAll(() => {
  process.env.AAG_MAIL_TEST = "1";
  process.env.AAG_SITE_URL = "http://localhost:3100";
});

describe("the tools routes", () => {
  it("refuse another site, a stranger and a wrong body type, and allow the signed-in customer", async () => {
    const { token } = await signIn("a", "a@example.test");
    const body = JSON.stringify({ name: "Screener", source: "https://example.test" });
    cookie = token;
    expect((await send(create, "POST", body, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await send(create, "POST", body, { "content-type": "text/plain" })).status).toBe(403);
    cookie = "";
    expect((await send(create, "POST", body)).status).toBe(401);
    cookie = "not-a-session";
    expect((await send(create, "POST", body)).status).toBe(401);
    cookie = token;
    const made = await send(create, "POST", body);
    expect(made.status).toBe(201);
    expect(await made.json()).toMatchObject({ name: "Screener", source: "https://example.test" });
  });

  it("answer 400, never 500, to a NUL, bad JSON, a wrong shape and a bad link", async () => {
    const { token } = await signIn("a", "a@example.test");
    cookie = token;
    for (const bad of [
      '{"name":"a\\u0000b"}',
      '{"name":"ok","source":"x\\u0000"}',
      '{"name":"a\u0000b"}', // a raw NUL byte in the text
      "{not json",
      "",
      "[]",
      "null",
      '{"name":""}',
      JSON.stringify({ name: "a".repeat(81) }),
      JSON.stringify({ name: "a", source: "javascript:alert(1)" }),
      JSON.stringify({ name: "a", source: "x".repeat(501) }),
    ]) {
      const response = await send(create, "POST", bad);
      expect(response.status, bad.slice(0, 40)).toBe(400);
    }
    // The neighbour that must pass: a lone surrogate is odd text but not a NUL.
    expect((await send(create, "POST", '{"name":"Odd \\ud800 name"}')).status).toBe(201);
    // A body over the limit is refused as too large.
    expect(
      (await send(create, "POST", JSON.stringify({ name: "a", source: "x".repeat(9_000) }))).status,
    ).toBe(413);
  });

  it("hold at most 25 tools per account (409), and another account's list is separate", async () => {
    const b = await signIn("b", "b@example.test");
    const c = await signIn("c", "c@example.test");
    cookie = b.token;
    for (let i = 0; i < MAX_TOOLS_PER_CUSTOMER; i++) {
      expect((await send(create, "POST", JSON.stringify({ name: `T${i}` }))).status).toBe(201);
    }
    const full = await send(create, "POST", JSON.stringify({ name: "One more" }));
    expect(full.status).toBe(409);
    expect(await b.store.tools(b.customer.id)).toHaveLength(MAX_TOOLS_PER_CUSTOMER);
    cookie = c.token;
    expect((await send(create, "POST", JSON.stringify({ name: "Mine" }))).status).toBe(201);
  });

  it("rename and remove only the signed-in customer's own tool, and 404 for another's", async () => {
    const d = await signIn("d", "d@example.test");
    const e = await signIn("e", "e@example.test");
    cookie = d.token;
    const { id } = (await (
      await send(create, "POST", JSON.stringify({ name: "Mine" }))
    ).json()) as {
      id: string;
    };
    // Another account cannot rename or remove it, and cannot tell it exists.
    cookie = e.token;
    expect((await send(PATCH, "PATCH", JSON.stringify({ name: "Taken" }), {}, id)).status).toBe(
      404,
    );
    expect((await send(DELETE, "DELETE", undefined, {}, id)).status).toBe(404);
    expect((await d.store.tool(d.customer.id, id))?.name).toBe("Mine");
    // The owner can, but not from another site, and not with a bad name.
    cookie = d.token;
    expect(
      (
        await send(
          PATCH,
          "PATCH",
          JSON.stringify({ name: "X" }),
          { "sec-fetch-site": "cross-site" },
          id,
        )
      ).status,
    ).toBe(403);
    expect(
      (await send(DELETE, "DELETE", undefined, { "sec-fetch-site": "cross-site" }, id)).status,
    ).toBe(403);
    expect((await send(PATCH, "PATCH", '{"name":"a\\u0000"}', {}, id)).status).toBe(400);
    expect((await send(PATCH, "PATCH", JSON.stringify({ name: "Renamed" }), {}, id)).status).toBe(
      204,
    );
    expect((await d.store.tool(d.customer.id, id))?.name).toBe("Renamed");
    expect((await send(DELETE, "DELETE", undefined, {}, id)).status).toBe(204);
    expect((await send(DELETE, "DELETE", undefined, {}, id)).status).toBe(404);
    cookie = "";
    expect((await send(DELETE, "DELETE", undefined, {}, id)).status).toBe(401);
  });
});

describe("saving a report into the list", () => {
  const { facts } = FULL_SCENARIOS.find(
    (s) => runFull(s.facts).result.review.level === "automatic",
  )!;
  const flow = (tool: string, extra: object = {}) =>
    JSON.stringify({
      started: true,
      company: "Northstar",
      tool,
      order: runFull(facts).questionsAsked,
      answers: facts,
      ...extra,
    });

  it("files a check under the chosen tool, or the tool of the same name, and never under another account's", async () => {
    const f = await signIn("f", "f@example.test");
    const g = await signIn("g", "g@example.test");
    cookie = f.token;
    const { id } = (await (
      await send(create, "POST", JSON.stringify({ name: "Screener" }))
    ).json()) as {
      id: string;
    };
    // Chosen tool.
    const chosen = await send(
      save,
      "POST",
      flow("Anything", { check: "11111111-1111-4111-8111-111111111111", toolId: id }),
    );
    expect(await chosen.json()).toMatchObject({ saved: true, toolId: id });
    // No tool chosen: the tool of that name, whatever its case, so a re-check is the same tool.
    const again = await send(
      save,
      "POST",
      flow(" screener ", { check: "22222222-2222-4222-8222-222222222222" }),
    );
    expect(await again.json()).toMatchObject({ toolId: id });
    expect(await f.store.tools(f.customer.id)).toHaveLength(1);
    // A new name makes a new tool.
    const other = (await (
      await send(save, "POST", flow("Ranker", { check: "33333333-3333-4333-8333-333333333333" }))
    ).json()) as { toolId: string };
    expect(other.toolId).not.toBe(id);
    expect(await f.store.tools(f.customer.id)).toHaveLength(2);
    // Another account's tool id: refused, nothing saved.
    cookie = g.token;
    const stolen = await send(
      save,
      "POST",
      flow("Screener", { check: "44444444-4444-4444-8444-444444444444", toolId: id }),
    );
    expect(stolen.status).toBe(404);
    expect(await g.store.reports(g.customer.id)).toHaveLength(0);
    expect(await g.store.tools(g.customer.id)).toHaveLength(0);
    // A wrong type of id is refused the same way.
    const odd = await send(
      save,
      "POST",
      flow("Screener", { check: "55555555-5555-4555-8555-555555555555", toolId: 7 }),
    );
    expect(odd.status).toBe(404);
    expect(await f.store.reports(f.customer.id)).toHaveLength(3);
  });
});

describe("odd text never makes a 500", () => {
  it("answers 404 to an id with a NUL and 400 to a NUL in the report's own names", async () => {
    const h = await signIn("h", "h@example.test");
    cookie = h.token;
    expect((await send(PATCH, "PATCH", JSON.stringify({ name: "X" }), {}, "a\u0000b")).status).toBe(
      404,
    );
    expect((await send(DELETE, "DELETE", undefined, {}, "a\u0000b")).status).toBe(404);
    const { facts } = FULL_SCENARIOS.find(
      (s) => runFull(s.facts).result.review.level === "automatic",
    )!;
    const flow = (extra: object) =>
      JSON.stringify({
        started: true,
        company: "Co",
        tool: "T",
        order: runFull(facts).questionsAsked,
        answers: facts,
        ...extra,
      });
    expect((await send(save, "POST", flow({ toolId: "a\u0000b" }))).status).toBe(404);
    expect((await send(save, "POST", flow({ tool: "T\u0000" }))).status).toBe(400);
    expect((await send(save, "POST", flow({ company: "C\u0000" }))).status).toBe(400);
    // The neighbour that must still work.
    expect(
      (await send(save, "POST", flow({ check: "66666666-6666-4666-8666-666666666666" }))).status,
    ).toBe(200);
  });

  it("leaves no empty tool behind when a save is refused because the account is full", async () => {
    const i = await signIn("i", "i@example.test");
    cookie = i.token;
    const { facts } = FULL_SCENARIOS.find(
      (s) => runFull(s.facts).result.review.level === "automatic",
    )!;
    for (let n = 0; n < MAX_SAVED_PER_CUSTOMER; n++) {
      await i.store.saveReport(i.customer.id, {
        id: `r${n}`,
        company: "Co",
        tool: "Old",
        applies: 0,
        cannotTell: 0,
        doesNotApply: 1,
        knowledgeVersion: "v",
        input: "{}",
      });
    }
    const body = JSON.stringify({
      started: true,
      company: "Co",
      tool: "Brand new name",
      order: runFull(facts).questionsAsked,
      answers: facts,
    });
    expect((await send(save, "POST", body)).status).toBe(409);
    expect(await i.store.tools(i.customer.id)).toEqual([]);
  });
});

describe("saving the same check again", () => {
  it("keeps it in the tool it is in, even after the tool was renamed", async () => {
    const j = await signIn("j", "j@example.test");
    cookie = j.token;
    const { facts } = FULL_SCENARIOS.find(
      (s) => runFull(s.facts).result.review.level === "automatic",
    )!;
    const body = JSON.stringify({
      started: true,
      company: "Co",
      tool: "Screener",
      check: "77777777-7777-4777-8777-777777777777",
      order: runFull(facts).questionsAsked,
      answers: facts,
    });
    const first = (await (await send(save, "POST", body)).json()) as { toolId: string };
    expect(
      (await send(PATCH, "PATCH", JSON.stringify({ name: "Ranker" }), {}, first.toolId)).status,
    ).toBe(204);
    const again = (await (await send(save, "POST", body)).json()) as { toolId: string | null };
    expect(again.toolId).toBe(first.toolId);
    expect(await j.store.tools(j.customer.id)).toHaveLength(1);
  });
});
