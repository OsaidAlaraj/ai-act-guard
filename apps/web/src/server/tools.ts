// The company tools list, server side: reading a request safely and choosing a report's tool.
import { customerStore } from "@aag/db";
import { randomUUID } from "node:crypto";
import { isToolId, toolInputFrom, type ToolInput } from "../lib/inventory";
import { currentCustomer } from "./account";
import { fromThisSite, mayEditTools } from "./account-guard";
import { callerKey } from "./limit";
import { readLimited } from "./read-page";

type Store = ReturnType<typeof customerStore>;
type Customer = NonNullable<Awaited<ReturnType<typeof currentCustomer>>>;
type Refused = { refuse: Response };

/** A name and a description at their longest, with room for the JSON around them. */
const MAX_BODY = 4_000;
const json = (status: number, body?: object) =>
  body ? Response.json(body, { status }) : new Response(null, { status });

/**
 * The signed-in customer and the checked name and link of a request that adds or renames a tool,
 * or the answer to send instead. Order: this site, a JSON body, the rate limit, who is asking, then
 * the body: a stranger is never told anything about the body.
 */
export async function toolRequest(
  request: Request,
): Promise<Refused | { customer: Customer; input: ToolInput }> {
  const who = await toolCaller(request, true);
  if ("refuse" in who) return who;
  const { customer } = who;
  const body = await readLimited(request, MAX_BODY);
  if (body === undefined) return { refuse: json(413) };
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    // Not JSON at all, including a raw NUL byte: a refusal, never an error.
    return { refuse: json(400, { problem: "bad" }) };
  }
  const input = toolInputFrom(value);
  if (!input.ok) return { refuse: json(400, { problem: input.problem }) };
  return { customer, input: input.value };
}

/** The same checks without a body, for a removal. */
export async function toolCaller(
  request: Request,
  json_ = false,
): Promise<Refused | { customer: Customer }> {
  if (!fromThisSite(request)) return { refuse: json(403) };
  if (json_ && !request.headers.get("content-type")?.startsWith("application/json")) {
    return { refuse: json(403) };
  }
  if (!mayEditTools(callerKey(request))) return { refuse: json(429) };
  const customer = await currentCustomer();
  if (!customer) return { refuse: json(401) };
  return { customer };
}

/**
 * The tool a saved report goes under: the one the customer chose (it must be theirs), else the one
 * with the report's own name, else a new one. At the cap, or for a name that is not allowed, the
 * report is saved in no tool rather than refused.
 */
export async function toolForReport(
  store: Store,
  customerId: string,
  report: { id: string; tool: string },
  chosen: unknown,
): Promise<{ toolId: string | undefined } | { notFound: true }> {
  if (chosen !== undefined && chosen !== null) {
    const held = isToolId(chosen) ? await store.tool(customerId, chosen) : undefined;
    return held ? { toolId: held.id } : { notFound: true };
  }
  // The same check saved again stays where it is, whatever its tool is called now.
  const held = await store.report(customerId, report.id);
  if (held?.toolId) return { toolId: held.toolId };
  const name = toolInputFrom({ name: report.tool.trim().slice(0, 80) });
  if (!name.ok) return { toolId: undefined };
  const same = await store.toolNamed(customerId, name.value.name);
  if (same) return { toolId: same.id };
  const made = await store.addTool(customerId, randomUUID(), name.value.name, "");
  return { toolId: made?.id };
}
