import { configFromEnv, createModelGateway } from "@aag/gateway";
import type { ModelPort } from "@aag/engine";
import { fetchPage } from "../../../server/fetch-page";
import { createCallBudget, readPage, type ReadInput } from "../../../server/read-page";

const DEFAULT_CALL_CAP = 60;
const MAX_BODY = 6_000;

let model: ModelPort | undefined;

/** The configured model behind its call budget; undefined until a model is set up. */
function configuredModel(): ModelPort | undefined {
  if (model || !process.env.AAG_MODEL_PROVIDER) return model;
  const cap = Number(process.env.AAG_MODEL_CALL_CAP ?? DEFAULT_CALL_CAP);
  model = createCallBudget(createModelGateway(configFromEnv(process.env)), cap);
  return model;
}

function parse(body: string): ReadInput | undefined {
  try {
    const data = JSON.parse(body) as Record<string, unknown>;
    const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    const input = { url: text(data.url), description: text(data.description) };
    return input.url || input.description ? input : undefined;
  } catch {
    return undefined;
  }
}

export async function POST(request: Request) {
  // Only this app's own page may ask: a JSON body from another site needs a preflight we refuse.
  const site = request.headers.get("sec-fetch-site");
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if ((site && site !== "same-origin") || !json) return new Response(null, { status: 403 });
  const body = await request.text();
  const input = body.length <= MAX_BODY ? parse(body) : undefined;
  if (!input) return new Response(null, { status: 400 });
  const result = await readPage(input, {
    model: configuredModel(),
    fetch: (url) => fetchPage(url, { testOrigin: process.env.AAG_TEST_PAGE_ORIGIN }),
  });
  return Response.json(result);
}
