import { currentCustomer } from "../../../../server/account";
import { mailMode } from "../../../../server/mail";

/** Whether accounts are open on this site, and who is signed in. */
export async function GET() {
  const customer = await currentCustomer();
  return Response.json(
    { open: mailMode() !== "closed", email: customer?.email ?? null },
    { headers: { "cache-control": "no-store" } },
  );
}
