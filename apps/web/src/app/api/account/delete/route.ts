import { customerStore } from "@aag/db";
import { currentCustomer } from "../../../../server/account";
import { fromThisSite } from "../../../../server/account-guard";
import { COOKIE } from "../../../../server/account-tokens";
import { database } from "../../../../server/expert";

/** Deletes the account, its reports, links and sessions. */
export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  const customer = await currentCustomer();
  // Not signed in any more: nothing was deleted, so nothing says it was.
  if (customer) await customerStore(await database()).deleteCustomer(customer.id);
  return new Response(null, {
    status: 303,
    headers: {
      location: customer ? "/account?deleted=1" : "/account",
      "set-cookie": `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    },
  });
}
