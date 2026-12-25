import { customerStore } from "@aag/db";
import { currentCustomer } from "../../../../server/account";
import { database } from "../../../../server/expert";
import { mailMode } from "../../../../server/mail";

/**
 * Test mode only (AAG_MAIL_TEST=1, never on Vercel): make the signed-in customer's saved reports
 * look as if they were saved against an older version, for the e2e run. Closed everywhere else.
 */
export async function POST(request: Request) {
  if (mailMode() !== "test") return new Response(null, { status: 404 });
  const customer = await currentCustomer();
  if (!customer) return new Response(null, { status: 401 });
  const { version, stale, flip } = (await request.json().catch(() => ({}))) as {
    version?: unknown;
    stale?: unknown;
    flip?: unknown;
  };
  if (typeof version !== "string" || version.length > 20)
    return new Response(null, { status: 400 });
  const store = customerStore(await database());
  for (const { customerId: _owner, createdAt: _at, ...report } of await store.reports(
    customer.id,
  )) {
    const snapshot = JSON.parse(report.ruleSnapshot || "{}") as {
      version?: string;
      rules?: Record<string, { verdict: string }>;
      sources?: Record<string, { fp: string }>;
    };
    snapshot.version = version;
    // `flip`: one rule that applies is recorded as not applying, as if its answer had since changed.
    const flipped =
      flip === true
        ? Object.values(snapshot.rules ?? {}).find((r) => r.verdict === "applies")
        : undefined;
    if (flipped) flipped.verdict = "does-not-apply";
    // An old fingerprint for every article: the content now differs from what was saved.
    // `stale` limits it to the first few articles (a preview of a small change); default all.
    const only = typeof stale === "number" ? stale : Infinity;
    for (const source of Object.values(snapshot.sources ?? {}).slice(0, only)) {
      source.fp = "saved-long-ago";
    }
    await store.saveReport(customer.id, {
      ...report,
      knowledgeVersion: version,
      ruleSnapshot: JSON.stringify(snapshot),
    });
  }
  return Response.json({ ok: true });
}
