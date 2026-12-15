import { logStore } from "@aag/db";
import { currentExpert, database } from "../../../../../server/expert";
import { filterLog, toCsv } from "../../../log-data";

/** The log as a download, filtered the way the page was. Only a signed-in expert gets it. */
export async function GET(request: Request) {
  if (!(await currentExpert())) return new Response("Not found", { status: 404 });
  const params = new URL(request.url).searchParams;
  const rows = filterLog(await logStore(await database()).list(), {
    period: params.get("period") ?? undefined,
    level: params.get("level") ?? undefined,
    role: params.get("role") ?? undefined,
  });
  const csv = params.get("format") !== "json";
  return new Response(csv ? toCsv(rows) : JSON.stringify(rows, null, 2), {
    headers: {
      "content-type": csv ? "text/csv; charset=utf-8" : "application/json",
      "content-disposition": `attachment; filename="assessment-log.${csv ? "csv" : "json"}"`,
      "cache-control": "no-store",
    },
  });
}
