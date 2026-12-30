import { helpStore, HELP_STATUSES } from "@aag/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Top } from "../../../../../brightline/shell";
import { CallButton } from "../../../../../components/help/HelpForms";
import { Thread, type Stage } from "../../../../../components/help/Thread";
import { tasksOf } from "../../../../../components/report/model";
import { restore, view } from "../../../../../lib/flow";
import { STATUS_LABEL } from "../../../../../lib/help";
import { currentExpert, database } from "../../../../../server/expert";

export const metadata = { title: "Help request" };

const when = (date: Date) => `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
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
  const status = found.status as Stage & keyof typeof STATUS_LABEL;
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
    <>
      <Top
        title={found.documentType}
        lead={`${found.tool} at ${found.company}, sent ${when(found.createdAt)}`}
        side={<Link href="/expert/help">All requests</Link>}
      />
      <Thread
        side="expert"
        status={status}
        top={
          next &&
          next !== "new" && (
            <div className="acts">
              <CallButton url={`${base}/status`} method="POST" body={{ status: next }}>
                {STEP_WORDS[next as keyof typeof STEP_WORDS]}
              </CallButton>
            </div>
          )
        }
        messages={[
          ...(found.note
            ? [
                {
                  id: "note",
                  mine: false,
                  who: "Customer",
                  when: when(found.createdAt),
                  body: found.note,
                },
              ]
            : []),
          ...messages.map((m) => ({
            id: m.id,
            mine: m.author !== "customer",
            who: m.author === "customer" ? "Customer" : `${m.authorName}, expert`,
            when: when(m.createdAt),
            body: m.body,
          })),
        ]}
        files={files.map((f) => ({
          id: f.id,
          name: f.name,
          mine: false,
          from: f.uploadedBy === "customer" ? "From the customer" : "From an expert",
        }))}
        filesRemoved={Boolean(found.filesRemovedAt) && files.length === 0}
        routes={{ messages: `${base}/messages`, files: `${base}/files` }}
        canWrite={status === "accepted" || status === "in-progress"}
        closedNote={
          status === "new" ? "Accept the request before you reply." : "This request is delivered."
        }
      >
        {todo && (
          <section>
            <h2>The to-do in the report</h2>
            <p>{todo.title}</p>
            {todo.because && <p className="hint">{todo.because}</p>}
            <p className="hint">
              {todo.who} · Effort: {todo.effort}
            </p>
          </section>
        )}
      </Thread>
    </>
  );
}
