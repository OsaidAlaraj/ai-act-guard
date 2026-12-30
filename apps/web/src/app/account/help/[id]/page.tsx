import { helpStore } from "@aag/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { moment } from "../../../../brightline/dates";
import { Solid } from "../../../../brightline/icons";
import { HELP_COPY, STATUS_LABEL, STATUS_SAYS } from "../../../../lib/help";
import { currentCustomer } from "../../../../server/account";
import { database } from "../../../../server/expert";
import { AccountShell } from "../../AccountShell";
import { DeleteFile, HelpReply, Withdraw } from "../HelpActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Help request", robots: { index: false } };

const STAGES = ["new", "accepted", "in-progress", "delivered"] as const;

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
  const at = STAGES.indexOf(status);
  const base = `/api/help/${id}`;

  return (
    <AccountShell
      email={customer.email}
      title={`Help request: ${found.tool}${found.company ? ` at ${found.company}` : ""}`}
      lead={`${found.documentType}. Asked ${moment(found.createdAt)}.`}
      side={<Link href="/account/help">All requests</Link>}
    >
      <div className="thread">
        <ol className="stages" aria-label="Status">
          {STAGES.map((s, i) => (
            <li
              key={s}
              data-state={i < at ? "done" : i === at ? "now" : "next"}
              aria-current={i === at ? "step" : undefined}
            >
              {STATUS_LABEL[s]}
            </li>
          ))}
        </ol>
        <p className="status-line">Status: {STATUS_LABEL[status]}</p>
        <p className="lead">{STATUS_SAYS[status]}</p>
        <div className="thread-in">
          <section aria-labelledby="talk">
            <h2 id="talk">Messages</h2>
            <p className="hint">{HELP_COPY.thread}</p>
            <ol className="talk">
              {found.note && (
                <li data-mine>
                  <p className="talk-t">{found.note}</p>
                  <p className="hint">Your note, {moment(found.createdAt)}</p>
                </li>
              )}
              {messages.map((m) => (
                <li key={m.id} data-mine={m.author === "customer" || undefined}>
                  <p className="talk-t">{m.body}</p>
                  <p className="hint">
                    {m.author === "customer" ? "You" : "Expert on our team"}, {moment(m.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
            {!found.note && messages.length === 0 && <p>No messages yet.</p>}
            {status !== "delivered" ? (
              <HelpReply messages={`${base}/messages`} files={`${base}/files`} />
            ) : (
              <p className="hint">
                This request is delivered, so it takes no more messages. You can start another from
                the report.
              </p>
            )}
          </section>
          <aside>
            <section aria-labelledby="files">
              <h2 id="files">Files</h2>
              {files.length === 0 ? (
                <p>{found.filesRemovedAt ? HELP_COPY.filesRemoved : "No files."}</p>
              ) : (
                <ul className="files">
                  {files.map((f) => (
                    <li key={f.id}>
                      <Solid name="doc" />
                      <span className="file-n">
                        <b title={f.name}>
                          <a href={`${base}/files/${f.id}`}>{f.name}</a>
                        </b>
                        <small>
                          {f.uploadedBy === "customer" ? "From you" : "From the expert"}
                        </small>
                      </span>
                      {f.uploadedBy === "customer" && (
                        <DeleteFile url={`${base}/files/${f.id}`} name={f.name} />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="withdraw" aria-labelledby="withdraw-h">
              <h2 id="withdraw-h">Withdraw</h2>
              <p className="hint">{HELP_COPY.withdrawNote}</p>
              <Withdraw url={base} />
            </section>
          </aside>
        </div>
      </div>
    </AccountShell>
  );
}
