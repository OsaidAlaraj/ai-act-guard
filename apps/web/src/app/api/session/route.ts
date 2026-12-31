import { currentCustomer } from "../../../server/account";
import { currentExpert } from "../../../server/expert";

/**
 * Who is signed in in this browser, as two yes/no answers, for the public header. The public
 * pages stay static; the header asks here after it loads. It says nothing about anyone else.
 */
export async function GET() {
  const [customer, expert] = await Promise.all([
    currentCustomer().catch(() => undefined),
    currentExpert().catch(() => undefined),
  ]);
  return Response.json(
    { customer: !!customer, expert: !!expert },
    { headers: { "cache-control": "no-store" } },
  );
}
