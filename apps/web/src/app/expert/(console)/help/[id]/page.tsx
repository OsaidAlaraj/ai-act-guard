import { HELP_STATUSES, helpStore } from "@aag/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "../../../../../brightline/icons";
import { tasksOf } from "../../../../../components/report/model";
import { restore, view } from "../../../../../lib/flow";
import { HELP_COPY, STATUS_LABEL, STATUS_SAYS } from "../../../../../lib/help";
import { currentExpert, database } from "../../../../../server/expert";
import { Top } from "../../../desk-parts";
import { HELP_STEPS } from "../../../help-steps";
import { ReplyForm, StepButton } from "../../../HelpActions";

export const metadata = { title: "Help request" };

const when = (date: Date) => date.toISOString().slice(0, 16).replace("T", " ");

export default async function HelpCasePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const { id } = await params;
  const store = helpStore(await database());
  const found = await store.getForExpert(id);
  if (!found) notFound();
  const messages = await store.messagesForExpert(id);
  const files = await store.filesForExpert(id);
  const status = found.status as keyof typeof STATUS_LABEL;
  const at = HELP_STATUSES.indexOf(status);
  const next = HELP_STATUSES[at + 1];
  const base = `/api/expert-help/${id}`;
  // The to-do the customer asked about, as the report printed it.
  const flow = restore(found.input);
  const current = view({ ...flow, confirmed: true, reading: false });
  const todo =
    current.kind === "result"
      ? tasksOf(flow, current.result).find((t) => t.title === found.documentType)
      : undefined;
  const step = next && next !== "new" ? HELP_STEPS[next as keyof typeof HELP_STEPS] : undefined;

  return (
    <>
      <Top
        title={`${found.tool} · ${found.company}`}
        lead={
          <>
            {found.documentType}. Asked {when(found.createdAt)} UTC
          </>
        }
        side={<Link href="/expert/help">Back to help requests</Link>}
      />
      <div className="thread">
        <ol className="stages" aria-label="Status">
          {HELP_STATUSES.map((s, i) => (
            <li
              key={s}
              data-state={i < at ? "done" : i === at ? "now" : "next"}
              aria-current={i === at ? "step" : undefined}
            >
              {STATUS_LABEL[s as keyof typeof STATUS_LABEL]}
            </li>
          ))}
        </ol>
        <p className="lead">
          <b>Status: {STATUS_LABEL[status]}.</b> {STATUS_SAYS[status]}
        </p>
        {step && next && (
          <StepButton
            url={`${base}/status`}
            status={next as "accepted" | "in-progress" | "delivered"}
            words={step}
          />
        )}
        <div className="thread-in">
          <section aria-labelledby="talk">
            <h2 id="talk">Messages</h2>
            <p className="hint">{HELP_COPY.thread}</p>
            <ol className="talk">
              {found.note && (
                <li>
                  <p className="talk-t">{found.note}</p>
                  <p className="hint">Customer’s note, {when(found.createdAt)} UTC</p>
                </li>
              )}
              {messages.map((m) => (
                <li key={m.id} data-mine={m.author === "customer" ? undefined : true}>
                  <p className="talk-t">{m.body}</p>
                  <p className="hint">
                    {m.author === "customer" ? "Customer" : `${m.authorName}, expert`},{" "}
                    {when(m.createdAt)} UTC
                  </p>
                </li>
              ))}
            </ol>
            {!found.note && messages.length === 0 && <p>No messages yet.</p>}
            {status !== "new" && status !== "delivered" ? (
              <ReplyForm messages={`${base}/messages`} files={`${base}/files`} />
            ) : status === "new" ? (
              <p className="hint">Accept the request to reply.</p>
            ) : (
              <p className="hint">This request is delivered.</p>
            )}
          </section>
          <aside>
            <section aria-labelledby="files">
              <h2 id="files">Files</h2>
              <p className="hint">{HELP_COPY.filesNotScanned}</p>
              {files.length === 0 ? (
                <p>{found.filesRemovedAt ? HELP_COPY.filesRemoved : "No files."}</p>
              ) : (
                <ul className="files">
                  {files.map((f) => (
                    <li key={f.id}>
                      <Icon name="doc" />
                      <span className="file-n">
                        <b title={f.name}>
                          <a href={`${base}/files/${f.id}`}>{f.name}</a>
                        </b>
                        <small>
                          {f.uploadedBy === "customer" ? "From the customer" : "From an expert"}
                        </small>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {todo && (
              <section aria-labelledby="todo">
                <h2 id="todo">The to-do in the report</h2>
                <p>{todo.title}</p>
                {todo.because && <p className="hint">{todo.because}</p>}
                <p className="hint">
                  {todo.who} · Effort: {todo.effort}
                </p>
              </section>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
