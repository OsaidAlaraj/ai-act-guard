import Link from "next/link";
import { helpStore } from "@aag/db";
import { notFound, redirect } from "next/navigation";

import { AccountShell } from "../../AccountShell";
import { CallButton, ReplyForm } from "../../../../components/help/HelpForms";
import { HELP_COPY, STATUS_LABEL, STATUS_SAYS } from "../../../../lib/help";
import { currentCustomer } from "../../../../server/account";
import { database } from "../../../../server/expert";

import "../../../keel-question.css";
import "../../../keel-account.css";
import "../../../keel-help.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Help request", robots: { index: false } };

const when = (date: Date) => date.toISOString().slice(0, 16).replace("T", " ");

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
  const status = found.status as keyof typeof STATUS_LABEL;
  const base = `/api/help/${id}`;

  return (
    <AccountShell email={customer.email} plain={false}>
      <section className="keel-saved">
        <p>
          <Link href="/account/help">Back to your help requests</Link>
        </p>
        <h1>
          Help request: {found.tool}
          {found.company ? ` at ${found.company}` : ""}
        </h1>
        <p className="keel-muted">
          {found.documentType}
          <br />
          Asked {when(found.createdAt)} UTC
        </p>
        <p className="keel-help-status">Status: {STATUS_LABEL[status]}</p>
        <p>{STATUS_SAYS[status]}</p>
        {found.note && <p className="keel-muted">Your note: {found.note}</p>}
        <p className="keel-muted">{HELP_COPY.thread}</p>

        <h2>Messages</h2>
        {messages.length === 0 ? (
          <p className="keel-muted">No messages yet.</p>
        ) : (
          <ol className="keel-help-thread">
            {messages.map((m) => (
              <li key={m.id} className="keel-help-msg">
                <h3>
                  {m.author === "customer" ? "You" : "Expert on our team"} · {when(m.createdAt)} UTC
                </h3>
                <p>{m.body}</p>
              </li>
            ))}
          </ol>
        )}

        <h2>Files</h2>
        {files.length === 0 ? (
          <p className="keel-muted">
            {found.filesRemovedAt ? HELP_COPY.filesRemoved : "No files."}
          </p>
        ) : (
          <ul className="keel-help-files">
            {files.map((f) => (
              <li key={f.id}>
                <a href={`${base}/files/${f.id}`}>{f.name}</a>
                <span className="keel-muted">
                  {f.uploadedBy === "customer" ? "from you" : "from the expert"}
                </span>
                {f.uploadedBy === "customer" && (
                  <CallButton
                    url={`${base}/files/${f.id}`}
                    method="DELETE"
                    secondary
                    label={`Delete ${f.name}`}
                  >
                    Delete
                  </CallButton>
                )}
              </li>
            ))}
          </ul>
        )}

        {status !== "delivered" && (
          <ReplyForm
            targets={{ messages: `${base}/messages`, files: `${base}/files` }}
            label={HELP_COPY.yourMessage}
            button={HELP_COPY.sendMessage}
          />
        )}

        <div className="keel-saved-foot">
          <details>
            <summary>{HELP_COPY.withdraw}</summary>
            <p>{HELP_COPY.withdrawNote}</p>
            <CallButton url={base} method="DELETE" secondary after="/account/help">
              Yes, withdraw it
            </CallButton>
          </details>
        </div>
      </section>
    </AccountShell>
  );
}
