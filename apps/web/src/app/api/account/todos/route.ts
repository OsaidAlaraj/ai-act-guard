import { customerStore, todoStore } from "@aag/db";
import { parseTodoValues } from "@aag/engine";
import { currentCustomer } from "../../../../server/account";
import { fromThisSite, mayEdit } from "../../../../server/account-guard";
import { database } from "../../../../server/expert";
import { callerKey } from "../../../../server/limit";
import { readLimited } from "../../../../server/read-page";
import { keyedTasks, plainId, today } from "../../../../server/report-todos";

const MAX_BODY = 4_000;
const MAX_ID = 100;

/** The saved report of the signed-in customer, or why not. Nothing about other accounts leaks. */
async function ownReport(reportId: unknown) {
  const customer = await currentCustomer();
  if (!customer) return { status: 401 as const };
  if (typeof reportId !== "string" || !plainId(reportId, MAX_ID)) {
    return { status: 400 as const };
  }
  const db = await database();
  const report = await customerStore(db).report(customer.id, reportId);
  return report ? { customer, report, db } : { status: 404 as const };
}

/** The to-dos of one saved report with what the customer recorded against each. */
export async function GET(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  if (!mayEdit(callerKey(request))) return new Response(null, { status: 429 });
  const found = await ownReport(new URL(request.url).searchParams.get("report"));
  if ("status" in found) return new Response(null, { status: found.status });
  const stored = await todoStore(found.db).forReport(found.customer.id, found.report.id);
  return Response.json({ today: today(), tasks: keyedTasks(found.report.input), stored });
}

/** Records owner, due date, status and note for one to-do of the customer's own saved report. */
export async function PUT(request: Request) {
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if (!fromThisSite(request) || !json) return new Response(null, { status: 403 });
  if (!mayEdit(callerKey(request))) return new Response(null, { status: 429 });
  if (!(await currentCustomer())) return new Response(null, { status: 401 });
  const body = await readLimited(request, MAX_BODY);
  if (body === undefined) return new Response(null, { status: 413 });
  let sent: unknown;
  try {
    sent = JSON.parse(body);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (typeof sent !== "object" || sent === null || Array.isArray(sent)) {
    return new Response(null, { status: 400 });
  }
  const { report: reportId, key, ...values } = sent as Record<string, unknown>;
  const found = await ownReport(reportId);
  if ("status" in found) return new Response(null, { status: found.status });
  // Only a to-do the report really has can be tracked.
  if (typeof key !== "string" || !keyedTasks(found.report.input).some((t) => t.key === key)) {
    return new Response(null, { status: 404 });
  }
  const parsed = parseTodoValues(values);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  // The report may have been deleted in another tab a moment ago.
  const done = await todoStore(found.db)
    .save(found.customer.id, found.report.id, key, parsed.value)
    .catch(() => false);
  if (!done) return new Response(null, { status: 404 });
  return Response.json({ saved: true, ...parsed.value, key });
}
