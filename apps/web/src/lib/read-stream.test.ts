import { describe, expect, it } from "vitest";
import { asStep, readReply, stepRows } from "./read-stream";
import type { Progress } from "../server/read-page";

const streamOf = (chunks: string[]) =>
  new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const c of chunks) controller.enqueue(new TextEncoder().encode(c));
        controller.close();
      },
    }),
    { headers: { "content-type": "application/x-ndjson" } },
  );

describe("asStep", () => {
  it("takes the four real steps", () => {
    expect(asStep({ step: "opened", path: "/" })).toEqual({ step: "opened", path: "/" });
    expect(asStep({ step: "read", path: "/ai-agents" })).toEqual({
      step: "read",
      path: "/ai-agents",
    });
    expect(asStep({ step: "chose", paths: ["/a", "/b"] })).toEqual({
      step: "chose",
      paths: ["/a", "/b"],
    });
    expect(asStep({ step: "checking" })).toEqual({ step: "checking" });
  });

  it("refuses anything else, so a path never carries markup or a long text", () => {
    expect(asStep({ step: "read", path: "<img src=x onerror=1>" })).toBeUndefined();
    expect(asStep({ step: "read", path: "/" + "a".repeat(100) })).toBeUndefined();
    expect(asStep({ step: "wat", path: "/" })).toBeUndefined();
    expect(asStep(null)).toBeUndefined();
    expect(asStep({ step: "chose", paths: ["/ok", "<b>"] })).toEqual({
      step: "chose",
      paths: ["/ok"],
    });
  });
});

describe("readReply", () => {
  it("reports each step as it arrives, even when a line is split across chunks, then returns the result", async () => {
    const seen: Progress[] = [];
    const line = JSON.stringify({ step: "opened", path: "/" });
    const reply = await readReply(
      streamOf([
        line.slice(0, 7),
        `${line.slice(7)}\n${JSON.stringify({ step: "checking" })}\n`,
        `${JSON.stringify({ done: { status: "ok", hints: [] } })}\n`,
      ]),
      (s) => seen.push(s),
    );
    expect(seen).toEqual([{ step: "opened", path: "/" }, { step: "checking" }]);
    expect(reply).toEqual({ status: "ok", hints: [] });
  });

  it("returns a plain JSON reply as it is, and nothing when the stream ends early", async () => {
    expect(await readReply(Response.json({ status: "busy" }), () => undefined)).toEqual({
      status: "busy",
    });
    expect(
      await readReply(streamOf([`${JSON.stringify({ step: "checking" })}\n`]), () => undefined),
    ).toBeUndefined();
  });

  it("skips a broken line and still reads the result", async () => {
    const reply = await readReply(
      streamOf([`not json\n${JSON.stringify({ done: { status: "failed" } })}\n`]),
      () => undefined,
    );
    expect(reply).toEqual({ status: "failed" });
  });
});

describe("stepRows", () => {
  const host = "shop.example";
  it("starts with the page being opened, marked as in progress", () => {
    expect(stepRows([], host)).toEqual([
      { key: "open", state: "now", text: "Opening shop.example…" },
    ]);
  });

  it("marks finished pages done and the others as being read, and never a page that failed after checking began", () => {
    const rows = stepRows(
      [
        { step: "opened", path: "/" },
        { step: "chose", paths: ["/a", "/b"] },
        { step: "read", path: "/a" },
      ],
      host,
    );
    expect(rows.map((r) => `${r.state}:${r.text}`)).toEqual([
      "done:Opened the front page",
      "done:Chose 2 more pages that describe the product",
      "done:Read /a",
      "now:Reading /b…",
    ]);
    const after = stepRows(
      [
        { step: "opened", path: "/" },
        { step: "chose", paths: ["/a", "/b"] },
        { step: "read", path: "/a" },
        { step: "checking" },
      ],
      host,
    );
    expect(after.at(-1)).toMatchObject({ state: "now", text: "Checking the answers three times" });
    expect(after.some((r) => r.text.startsWith("Reading /b"))).toBe(false);
  });
});
