import Link from "next/link";
import { helpStore } from "@aag/db";
import { notFound, redirect } from "next/navigation";

import { AccountShell } from "../../AccountShell";
import { Thread, type Stage } from "../../../../components/help/Thread";
import { Withdraw } from "../../../../components/help/Withdraw";
import { HELP_COPY, STATUS_LABEL } from "../../../../lib/help";
import { currentCustomer } from "../../../../server/account";
import { database } from "../../../../server/expert";

export const dynamic = "force-dynamic";
export const metadata = { title: "Help request", robots: { index: false } };

const when = (date: Date) => `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;

export default async function HelpCasePage({ params }: { params: Promise<{ id: string }> }) {
  const customer = await currentCustomer();
  if (!customer) redirect("/account");
  const { id } = await params;
  const store = helpStore(await database());
  await store.purgeExpiredFiles();
  const found = await store.getForCustomer(customer.id, id);
  if (!found) notFound();
  const messages = (await store.messagesForCustomer(customer.id, id)) ?? [];
  const files = await store.filesForCustomer(customer.id, id);
  const status = found.status as Stage & keyof typeof STATUS_LABEL;
  const base = `/api/help/${id}`;

  return (
    <AccountShell
      email={customer.email}
      title={found.documentType}
      lead={`${found.tool}${found.company ? ` at ${found.company}` : ""}, sent ${when(found.createdAt)}`}
      side={<Link href="/account/help">All requests</Link>}
    >
      <Thread
        side="customer"
        status={status}
        messages={[
          ...(found.note
            ? [
                {
                  id: "note",
                  mine: true,
                  who: "You",
                  when: when(found.createdAt),
                  body: found.note,
                },
              ]
            : []),
          ...messages.map((m) => ({
            id: m.id,
            mine: m.author === "customer",
            who: m.author === "customer" ? "You" : "Expert on our team",
            when: when(m.createdAt),
            body: m.body,
          })),
        ]}
        files={files.map((f) => ({
          id: f.id,
          name: f.name,
          mine: f.uploadedBy === "customer",
          from: f.uploadedBy === "customer" ? "From you" : "From the expert",
        }))}
        filesRemoved={Boolean(found.filesRemovedAt) && files.length === 0}
        routes={{ messages: `${base}/messages`, files: `${base}/files` }}
        canWrite={status !== "delivered"}
        closedNote="This request is delivered, so it takes no more messages. You can start another from the report."
      >
        <section className="withdraw">
          <h2>Withdraw</h2>
          <p className="hint">{HELP_COPY.withdrawNote}</p>
          <Withdraw url={base} after="/account/help" />
        </section>
      </Thread>
    </AccountShell>
  );
}
