import { helpStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { day } from "../../../brightline/dates";
import { Empty } from "../../../brightline/ui";
import { HELP_COPY, STATUS_LABEL, STATUS_SAYS } from "../../../lib/help";
import { currentCustomer } from "../../../server/account";
import { database } from "../../../server/expert";
import { mailMode } from "../../../server/mail";
import { AccountShell } from "../AccountShell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your help requests", robots: { index: false } };

type Status = keyof typeof STATUS_LABEL;

export default async function HelpRequestsPage() {
  const customer = mailMode() === "closed" ? undefined : await currentCustomer();
  if (!customer) redirect("/account");
  const help = helpStore(await database());
  await help.purgeExpiredFiles();
  const found = await help.forCustomer(customer.id);
  // Whether the last word was ours: a reply is easy to miss when the e-mail leaves it out (F-41).
  const cases = await Promise.all(
    found.map(async (c) => ({
      ...c,
      last: (await help.messagesForCustomer(customer.id, c.id))?.at(-1),
    })),
  );

  return (
    <AccountShell
      email={customer.email}
      title="Help requests"
      lead={cases.length ? HELP_COPY.thread : undefined}
    >
      {cases.length === 0 ? (
        <Empty title="No requests">
          <p>{HELP_COPY.empty}</p>
          <Link className="btn btn-main" href="/account">
            See your reports
          </Link>
        </Empty>
      ) : (
        <ol className="asks">
          {cases.map((c) => {
            const status = c.status as Status;
            const ours = c.last && c.last.author !== "customer";
            return (
              <li key={c.id}>
                <Link
                  href={`/account/help/${c.id}`}
                  data-live={status !== "delivered" || undefined}
                >
                  <span className="asks-s">{STATUS_LABEL[status]}</span>
                  <span>
                    <b>
                      {c.tool}
                      {c.company ? ` at ${c.company}` : ""}: {c.documentType}
                    </b>
                    <small>
                      {ours && c.last ? (
                        <strong>Reply from us on {day(c.last.createdAt)}. </strong>
                      ) : null}
                      Asked {day(c.createdAt)}. {ours ? "" : STATUS_SAYS[status]}
                    </small>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </AccountShell>
  );
}
