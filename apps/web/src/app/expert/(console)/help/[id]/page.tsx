import { helpStore, HELP_STATUSES } from "@aag/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { tasksOf } from "../../../../../components/report/model";
import { CallButton, ReplyForm } from "../../../../../components/help/HelpForms";
import { restore, view } from "../../../../../lib/flow";
import { HELP_COPY, STATUS_LABEL, STATUS_SAYS } from "../../../../../lib/help";
import { currentExpert, database } from "../../../../../server/expert";
import "../../../../keel-help.css";

export const metadata = { title: "Help request" };

const when = (date: Date) => date.toISOString().slice(0, 16).replace("T", " ");
const STEP_WORDS = {
  accepted: "Accept this request",
  "in-progress": "Mark in progress",
  delivered: "Mark delivered",
} as const;

export default async function HelpCasePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const { id } = await params;
  const store = helpStore(await database());
  const found = await store.getForExpert(id);
  if (!found) notFound();
  const messages = await store.messagesForExpert(id);
  const files = await store.filesForExpert(id);
  const status = found.status as keyof typeof STATUS_LABEL;
  const next = HELP_STATUSES[HELP_STATUSES.indexOf(status) + 1];
  const base = `/api/expert-help/${id}`;
  // The to-do the customer asked about, as the report printed it.
  const flow = restore(found.input);
  const current = view({ ...flow, confirmed: true, reading: false });
  const todo =
    current.kind === "result"
      ? tasksOf(flow, current.result).find((t) => t.title === found.documentType)
      : undefined;

  return (
    <div className="expert desk">
      <p>
        <Link href="/expert/help">Back to help requests</Link>
      </p>
      <h1 className="keel-headline">
        {found.tool} · {found.company}
      </h1>
      <p className="desk-sub">
        {found.documentType}
        <br />
        Asked {when(found.createdAt)} UTC
      </p>
      <p className="keel-help-status">Status: {STATUS_LABEL[status]}</p>
      <p>{STATUS_SAYS[status]}</p>
      {next && next !== "new" && (
        <CallButton url={`${base}/status`} method="POST" body={{ status: next }}>
          {STEP_WORDS[next as keyof typeof STEP_WORDS]}
        </CallButton>
      )}
      {found.note && (
        <section className="card">
          <h2>The customer's note</h2>
          <p className="keel-help-msg-body">{found.note}</p>
        </section>
      )}
      {todo && (
        <section className="card">
          <h2>The to-do in the report</h2>
          <p>{todo.title}</p>
          {todo.because && <p className="muted">{todo.because}</p>}
          <p className="muted">
            {todo.who} · Effort: {todo.effort}
          </p>
        </section>
      )}

      <h2>Messages</h2>
      {messages.length === 0 ? (
        <p className="muted">No messages yet.</p>
      ) : (
        <ol className="keel-help-thread">
          {messages.map((m) => (
            <li key={m.id} className="keel-help-msg">
              <h3>
                {m.author === "customer" ? "Customer" : m.authorName} · {when(m.createdAt)} UTC
              </h3>
              <p>{m.body}</p>
            </li>
          ))}
        </ol>
      )}

      <h2>Files</h2>
      <p className="muted">{HELP_COPY.filesNotScanned}</p>
      {files.length === 0 ? (
        <p className="muted">{found.filesRemovedAt ? HELP_COPY.filesRemoved : "No files."}</p>
      ) : (
        <ul className="keel-help-files">
          {files.map((f) => (
            <li key={f.id}>
              <a href={`${base}/files/${f.id}`}>{f.name}</a>
              <span className="muted">
                {f.uploadedBy === "customer" ? "from the customer" : "from an expert"}
              </span>
            </li>
          ))}
        </ul>
      )}

      {status !== "new" && status !== "delivered" ? (
        <ReplyForm
          targets={{ messages: `${base}/messages`, files: `${base}/files` }}
          label="Your reply"
          button="Send reply"
        />
      ) : status === "new" ? (
        <p className="muted">Accept the request to reply.</p>
      ) : null}
      <p className="muted">{HELP_COPY.thread}</p>
    </div>
  );
}
