"use client";
// One help request as both sides see it: where it stands, what was said, the files. The customer's
// and the expert's pages hand it the same shape and their own routes.
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Icon, Solid } from "../../brightline/icons";
import { Btn, Fault, Field, IconBtn, ask, toast } from "../../brightline/ui";
import { HELP_COPY, STATUS_LABEL, STATUS_SAYS } from "../../lib/help";
import { fileProblem } from "./problems";

export const STAGES = ["new", "accepted", "in-progress", "delivered"] as const;
export type Stage = (typeof STAGES)[number];

export function Stages({ at }: { at: Stage }) {
  const n = STAGES.indexOf(at);
  return (
    <ol className="stages" aria-label="Status">
      {STAGES.map((s, i) => (
        <li
          key={s}
          data-state={i < n ? "done" : i === n ? "now" : "next"}
          aria-current={i === n ? "step" : undefined}
        >
          {STATUS_LABEL[s]}
        </li>
      ))}
    </ol>
  );
}

export interface Talk {
  id: string;
  /** Spoken by the side that is reading. */
  mine: boolean;
  /** "You", "Customer", "Ada, expert". */
  who: string;
  /** Already formatted, in UTC. */
  when: string;
  body: string;
}
export interface Attached {
  id: string;
  name: string;
  /** Added by the side that is reading, so it can delete it. */
  mine: boolean;
  from: string;
}

export function Thread({
  side,
  status,
  messages,
  files,
  filesRemoved,
  routes,
  canWrite,
  closedNote,
  top,
  children,
}: {
  side: "customer" | "expert";
  status: Stage;
  messages: readonly Talk[];
  files: readonly Attached[];
  filesRemoved: boolean;
  routes: { messages: string; files: string };
  canWrite: boolean;
  closedNote: string;
  top?: ReactNode;
  children?: ReactNode;
}) {
  const router = useRouter();
  const mine = side === "customer";
  const [text, setText] = useState("");
  const [fault, setFault] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [fileFault, setFileFault] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!text.trim()) {
      setFault("Write a message first.");
      return;
    }
    setFault("");
    setProblem("");
    setBusy(true);
    try {
      const sent = await fetch(routes.messages, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body: text }),
      });
      if (!sent.ok) {
        setProblem(
          sent.status === 409
            ? "This conversation holds as many messages as it can."
            : "The message could not be sent. Try again in a moment.",
        );
        return;
      }
      setText("");
      toast(mine ? "Message sent." : "Reply sent.");
      router.refresh();
    } catch {
      setProblem("The message could not be sent. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  async function add(file: File | undefined) {
    if (picker.current) picker.current.value = "";
    if (!file) return;
    setFileFault("");
    try {
      const sent = await fetch(routes.files, {
        method: "POST",
        headers: {
          "content-type": "application/octet-stream",
          "x-file-name": encodeURIComponent(file.name),
        },
        body: file,
      });
      if (!sent.ok) {
        const reason = ((await sent.json().catch(() => ({}))) as { reason?: string }).reason;
        setFileFault(fileProblem(reason));
        return;
      }
      toast("File added.");
      router.refresh();
    } catch {
      setFileFault("The file was not added. Try again in a moment.");
    }
  }

  async function remove(f: Attached) {
    const yes = await ask({
      title: "Delete this file?",
      text: `${f.name} is removed for you and for our experts.`,
      yes: "Delete file",
      stop: true,
    });
    if (!yes) return;
    const gone = await fetch(`${routes.files}/${f.id}`, { method: "DELETE" }).catch(
      () => undefined,
    );
    if (gone?.ok) router.refresh();
    else setFileFault("The file was not deleted. Try again in a moment.");
  }

  return (
    <div className="thread">
      <Stages at={status} />
      <p className="lead">{STATUS_SAYS[status]}</p>
      {top}
      <div className="thread-in">
        <section aria-labelledby="talk">
          <h2 id="talk">Messages</h2>
          <p className="hint">{HELP_COPY.thread}</p>
          {messages.length > 0 ? (
            <ol className="talk">
              {messages.map((m) => (
                <li key={m.id} data-mine={m.mine || undefined}>
                  <p className="talk-t">{m.body}</p>
                  <p className="hint">
                    {m.who}, {m.when}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p>No messages yet.</p>
          )}
          {canWrite ? (
            <form className="stack" onSubmit={send} noValidate>
              <Field
                as="textarea"
                rows={4}
                maxLength={4000}
                label={mine ? HELP_COPY.yourMessage : "Your reply"}
                value={text}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setText(e.currentTarget.value)
                }
                fault={fault || problem}
              />
              <div className="acts">
                <Btn kind="main" type="submit" busy={busy}>
                  {mine ? HELP_COPY.sendMessage : "Send reply"}
                </Btn>
              </div>
            </form>
          ) : (
            <p className="hint">{closedNote}</p>
          )}
        </section>
        <aside>
          <section aria-labelledby="files">
            <h2 id="files">Files</h2>
            {filesRemoved ? (
              <p>{HELP_COPY.filesRemoved}</p>
            ) : (
              <>
                {!mine && <p className="hint">{HELP_COPY.filesNotScanned}</p>}
                {files.length === 0 && <p>No files.</p>}
                <ul className="files">
                  {files.map((f) => (
                    <li key={f.id}>
                      <Solid name="doc" />
                      <span className="file-n">
                        <b title={f.name}>{f.name}</b>
                        <small>{f.mine ? "Added by you" : f.from}</small>
                      </span>
                      <a
                        className="btn btn-quiet btn-small btn-icon"
                        href={`${routes.files}/${f.id}`}
                        data-tip="Download"
                        aria-label={`Download ${f.name}`}
                      >
                        <Icon name="download" />
                      </a>
                      {f.mine && (
                        <IconBtn
                          icon="trash"
                          tip="Delete"
                          about={` ${f.name}`}
                          onClick={() => void remove(f)}
                        />
                      )}
                    </li>
                  ))}
                </ul>
                {canWrite && (
                  <Field
                    type="file"
                    label="Add a file"
                    hint={HELP_COPY.fileHint}
                    accept=".pdf,.docx"
                    inputRef={picker}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      void add(e.currentTarget.files?.[0])
                    }
                  />
                )}
                <Fault>{fileFault}</Fault>
              </>
            )}
          </section>
          {children}
        </aside>
      </div>
    </div>
  );
}
