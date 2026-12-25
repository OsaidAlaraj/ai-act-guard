import { testMailFor } from "../../../../server/mail";

/** Test mode only (AAG_MAIL_TEST=1): the last mail sent to an address, for the e2e run. */
export async function GET(request: Request) {
  const to = new URL(request.url).searchParams.get("to") ?? "";
  const mail = testMailFor(to);
  return mail ? Response.json(mail) : new Response(null, { status: 404 });
}
