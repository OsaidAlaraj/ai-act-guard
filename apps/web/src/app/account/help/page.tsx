import { helpStore } from "@aag/db";
import { Inbox } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "../../../components/ui/card";
import { HELP_COPY, STATUS_LABEL } from "../../../lib/help";
import { currentCustomer } from "../../../server/account";
import { database } from "../../../server/expert";
import { mailMode } from "../../../server/mail";
import { AccountShell } from "../AccountShell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your help requests", robots: { index: false } };

export default async function HelpRequestsPage() {
  const customer = mailMode() === "closed" ? undefined : await currentCustomer();
  if (!customer) redirect("/account");
  const help = helpStore(await database());
  await help.purgeExpiredFiles();
  const cases = await help.forCustomer(customer.id);

  return (
    <AccountShell email={customer.email}>
      <h1 className="text-[2rem] leading-tight">Your help requests</h1>
      {cases.length === 0 ? (
        <Card className="items-center gap-3 border-0 bg-muted px-6 py-10 text-center">
          <Inbox aria-hidden="true" className="size-6 text-muted-foreground" />
          <p className="max-w-prose text-sm text-muted-foreground">{HELP_COPY.empty}</p>
        </Card>
      ) : (
        <ul className="rise flex flex-col gap-3">
          {cases.map((c) => (
            <li key={c.id}>
              <Card className="flex-row flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors duration-200 hover:border-foreground/25">
                <Link
                  className="font-medium underline-offset-4 hover:underline"
                  href={`/account/help/${c.id}`}
                >
                  {c.tool}
                  {c.company ? ` at ${c.company}` : ""}: {c.documentType}
                </Link>
                <span className="text-sm text-muted-foreground">
                  Status: {STATUS_LABEL[c.status as keyof typeof STATUS_LABEL]}
                </span>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
