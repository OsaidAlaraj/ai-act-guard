import { noticeStore } from "@aag/db";
import { currentCustomer } from "../../../../server/account";
import { fromThisSite, mayEdit } from "../../../../server/account-guard";
import { database } from "../../../../server/expert";
import { lawNoticesOpen, optIn } from "../../../../server/law-notices";
import { readLimited } from "../../../../server/read-page";

const back = (path: string) => new Response(null, { status: 303, headers: { location: path } });

/** The signed-in customer's choice about law-change notices: a ticked box is yes, else no. */
export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  const customer = await currentCustomer();
  if (!customer) return back("/account");
  if (!mayEdit(customer.id)) return new Response(null, { status: 429 });
  const body = await readLimited(request, 200);
  if (body === undefined) return new Response(null, { status: 413 });
  const db = await database();
  if (new URLSearchParams(body).get("notices") !== "on") {
    await noticeStore(db).turnOff(customer.id);
    return back("/account/settings?notices=off");
  }
  if (!lawNoticesOpen()) return new Response(null, { status: 404 });
  await optIn(db, customer.id);
  return back("/account/settings?notices=on");
}
