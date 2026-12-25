import { customerStore } from "@aag/db";
import { currentCustomer } from "../../../../server/account";
import { fromThisSite } from "../../../../server/account-guard";
import { database } from "../../../../server/expert";

export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  const customer = await currentCustomer();
  const id = String((await request.formData().catch(() => null))?.get("id") ?? "");
  if (customer && id) await customerStore(await database()).deleteReport(customer.id, id);
  return new Response(null, { status: 303, headers: { location: "/account" } });
}
