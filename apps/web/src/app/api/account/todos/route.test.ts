import { customerStore, openLocalDb, todoStore } from "@aag/db";
import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { database } from "../../../../server/expert";
import { keyedTasks } from "../../../../server/report-todos";
import { savedReportFrom } from "../../../../server/saved-report";

// The app keeps one database per process; the test gives it one in memory, never a folder.
(globalThis as { aagDb?: unknown }).aagDb = openLocalDb();

// Who is signed in is the one thing the test chooses; everything else is the real code.
let signedIn: { id: string; email: string } | undefined;
vi.mock("../../../../server/account", () => ({ currentCustomer: async () => signedIn }));

const { GET, PUT } = await import("./route");

const facts = FULL_SCENARIOS.find((s) => keyedTasks(inputFor(s.facts)).length > 0)!.facts;
function inputFor(f: Record<string, string>) {
  return savedReportFrom(
    JSON.stringify({
      started: true,
      company: "Northstar",
      tool: "Screener",
      order: runFull(f).questionsAsked,
      answers: f,
    }),
  )!.input;
}
const report = {
  ...savedReportFrom(
    JSON.stringify({
      started: true,
      company: "Northstar",
      tool: "Screener",
      order: runFull(facts).questionsAsked,
      answers: facts,
    }),
  )!,
};
const keys = keyedTasks(report.input).map((t) => t.key);

const put = (body: unknown, headers: Record<string, string> = {}) =>
  PUT(
    new Request("http://x/api/account/todos", {
      method: "PUT",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const get = (id: string, headers: Record<string, string> = {}) =>
  GET(new Request(`http://x/api/account/todos?report=${encodeURIComponent(id)}`, { headers }));
const edit = { owner: "Ada", due: "2026-03-01", status: "in-progress", note: "Ask the vendor" };

let ada: { id: string; email: string };
let bob: { id: string; email: string };
beforeEach(async () => {
  const store = customerStore(await database());
  const n = `${Math.random()}`.slice(2);
  ada = (await store.upsert(`ada-${n}`, `ada-${n}@example.test`))!;
  bob = (await store.upsert(`bob-${n}`, `bob-${n}@example.test`))!;
  await store.saveReport(ada.id, report);
  signedIn = ada;
});

describe("PUT /api/account/todos", () => {
  it("records a to-do of the customer's own report, and GET shows it with the list", async () => {
    const res = await put({ report: report.id, key: keys[0], ...edit });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ saved: true, key: keys[0], ...edit });
    const list = (await (await get(report.id)).json()) as {
      today: string;
      tasks: { key: string }[];
      stored: { key: string; owner: string }[];
    };
    expect(list.tasks.map((t) => t.key)).toEqual(keys);
    expect(list.stored).toMatchObject([{ key: keys[0], owner: "Ada", status: "in-progress" }]);
    expect(list.today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("stores the note as given: text, never turned into markup", async () => {
    const note = `<img src=x onerror=alert(1)> & "quotes"`;
    await put({ report: report.id, key: keys[0], ...edit, note });
    const stored = await todoStore(await database()).forReport(ada.id, report.id);
    expect(stored[0]!.note).toBe(note);
  });

  it("is refused for another account's report and shows that account nothing", async () => {
    await put({ report: report.id, key: keys[0], ...edit });
    signedIn = bob;
    // Must fire: Bob holds no such report, so he can neither change nor read Ada's.
    expect((await put({ report: report.id, key: keys[0], ...edit, owner: "Eve" })).status).toBe(
      404,
    );
    expect((await get(report.id)).status).toBe(404);
    const mine = await todoStore(await database()).forReport(ada.id, report.id);
    expect(mine[0]!.owner).toBe("Ada");
    // Must not fire: when Bob holds a report of his own with the same id, it is his alone.
    await customerStore(await database()).saveReport(bob.id, report);
    expect((await put({ report: report.id, key: keys[0], ...edit, owner: "Bob" })).status).toBe(
      200,
    );
    expect((await todoStore(await database()).forReport(ada.id, report.id))[0]!.owner).toBe("Ada");
  });

  it("needs a signed-in customer", async () => {
    signedIn = undefined;
    expect((await put({ report: report.id, key: keys[0], ...edit })).status).toBe(401);
    expect((await get(report.id)).status).toBe(401);
  });

  it("refuses other sites and a wrong content type, and lets this site's own pages through", async () => {
    const body = { report: report.id, key: keys[0], ...edit };
    expect((await put(body, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await get(report.id, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await put(body, { "content-type": "text/plain" })).status).toBe(403);
    expect((await put(body, { "sec-fetch-site": "same-origin" })).status).toBe(200);
  });

  it("answers 400, never 500, to bodies that are not a to-do", async () => {
    for (const body of [
      "null",
      "[]",
      "5",
      '"x"',
      "not json",
      "{",
      "\u0000",
      '{"report":"a\u0000"}',
    ]) {
      expect((await put(body)).status, JSON.stringify(body)).toBe(400);
    }
    // NUL inside a text field, sent the legal way, as an escape.
    for (const field of ["owner", "note"]) {
      const body = `{"report":"${report.id}","key":"${keys[0]}","status":"open","${field}":"a\\u0000b"}`;
      expect((await put(body)).status, field).toBe(400);
    }
    expect(
      (await put({ report: report.id, key: keys[0], status: "open", owner: "x" })).status,
    ).toBe(200);
  });

  it("answers 400 for a bad value and 404 for a to-do the report does not have", async () => {
    const base = { report: report.id, key: keys[0], ...edit };
    expect((await put({ ...base, status: "finished" })).status).toBe(400);
    expect((await put({ ...base, due: "2026-02-30" })).status).toBe(400);
    expect((await put({ ...base, owner: "o".repeat(81) })).status).toBe(400);
    expect((await put({ ...base, note: "n".repeat(501) })).status).toBe(400);
    expect((await put({ ...base, key: "not-a-todo" })).status).toBe(404);
    expect((await put({ ...base, key: 5 })).status).toBe(404);
    expect((await put({ ...base, report: "nope" })).status).toBe(404);
    expect((await put({ ...base, report: 5 })).status).toBe(400);
    expect((await put({ ...base, report: "r".repeat(101) })).status).toBe(400);
    expect((await put(base)).status).toBe(200);
  });

  it("answers 400, never 500, to a NUL in the report id, escaped in JSON or in the address", async () => {
    const body = `{"report":"a\\u0000b","key":"${keys[0]}","status":"open"}`;
    expect((await put(body)).status).toBe(400);
    expect((await get("a\u0000b")).status).toBe(400);
    expect((await get("a\u0007b")).status).toBe(400);
    expect((await get(report.id)).status).toBe(200);
  });

  it("refuses a body over the limit", async () => {
    const big = { report: report.id, key: keys[0], ...edit, note: "n".repeat(5_000) };
    expect((await put(big)).status).toBe(413);
  });

  it("puts an untouched to-do back to nothing stored", async () => {
    await put({ report: report.id, key: keys[0], ...edit });
    await put({ report: report.id, key: keys[0], status: "open" });
    expect(await todoStore(await database()).forReport(ada.id, report.id)).toEqual([]);
  });
});
