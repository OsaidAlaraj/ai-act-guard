import { fetchPage } from "../../../server/fetch-page";
import { readLimited, readPage, type ReadInput } from "../../../server/read-page";
import { configuredModel } from "../../../server/model";
import { MAX_FILE_BYTES } from "../../../server/read-document";
import { callerKey, createLimiter, READINGS_PER_VISITOR } from "../../../server/limit";

/** Readings at the same time; each can fetch a page and hold the model. */
const MAX_RUNNING = 3;
/** Room for the longest description in any script, escaped, and one file as base64. */
const MAX_BODY = 20_000 + Math.ceil(MAX_FILE_BYTES / 3) * 4;
/** A reading that takes longer gives up, so its slot is freed. */
const DEADLINE_MS = 240_000;

const allow = createLimiter(READINGS_PER_VISITOR, 600_000);
let running = 0;

function parse(body: string): ReadInput | undefined {
  try {
    const data = JSON.parse(body) as Record<string, unknown>;
    const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    const input = {
      url: text(data.url),
      tool: text(data.tool).slice(0, 200),
      description: text(data.description),
      file: text(data.file),
    };
    return input.url || input.description || input.file ? input : undefined;
  } catch {
    return undefined;
  }
}

export async function POST(request: Request) {
  // Only this app's own page may ask: a JSON body from another site needs a preflight we refuse.
  const site = request.headers.get("sec-fetch-site");
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if ((site && site !== "same-origin") || !json) return new Response(null, { status: 403 });
  // Before the body is read, so a refused visitor costs next to nothing.
  if (!allow(callerKey(request))) return Response.json({ status: "too-many" }, { status: 429 });
  const body = await readLimited(request, MAX_BODY);
  const input = body === undefined ? undefined : parse(body);
  if (!input) return new Response(null, { status: 400 });
  if (running >= MAX_RUNNING) return Response.json({ status: "busy" }, { status: 429 });
  running += 1;
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(DEADLINE_MS)]);
  try {
    const result = await readPage(input, {
      model: configuredModel(),
      signal,
      fetch: (url) => fetchPage(url, { testOrigin: process.env.AAG_TEST_PAGE_ORIGIN, signal }),
    });
    return Response.json(result);
  } finally {
    running -= 1;
  }
}
