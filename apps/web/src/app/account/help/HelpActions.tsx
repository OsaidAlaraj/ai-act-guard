"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Btn, Field, IconBtn, ask, toast } from "../../../brightline/ui";
import { fileProblem } from "../../../components/help/problems";
import { HELP_COPY } from "../../../lib/help";

const json = { "content-type": "application/json" };

/** One message and one file in a case. A refused file says why, and does not cost the message. */
export function HelpReply({ messages, files }: { messages: string; files: string }) {
  const router = useRouter();
  const picked = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [value, setValue] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const attached = picked.current?.files?.[0];
    if (!value.trim() && !attached) {
      setProblem("Write a message or choose a file.");
      return;
    }
    setBusy(true);
    setProblem("");
    try {
      if (value.trim()) {
        const sent = await fetch(messages, {
          method: "POST",
          headers: json,
          body: JSON.stringify({ body: value }),
        });
        if (!sent.ok) {
          setProblem(
            sent.status === 409
              ? "This conversation holds as many messages as it can."
              : "The message could not be sent. Try again in a moment.",
          );
          return;
        }
        setValue("");
        toast("Message sent.");
      }
      if (attached) {
        const sent = await fetch(files, {
          method: "POST",
          headers: {
            "content-type": "application/octet-stream",
            "x-file-name": encodeURIComponent(attached.name),
          },
          body: attached,
        });
        if (!sent.ok) {
          const reason = ((await sent.json().catch(() => ({}))) as { reason?: string }).reason;
          setProblem(fileProblem(reason));
          router.refresh();
          return;
        }
        if (picked.current) picked.current.value = "";
        toast("File added.");
      }
      router.refresh();
    } catch {
      setProblem("The message could not be sent. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="talk-form" onSubmit={submit} noValidate>
      <Field
        as="textarea"
        rows={4}
        maxLength={4000}
        label={HELP_COPY.yourMessage}
        value={value}
        onChange={(event: { currentTarget: { value: string } }) =>
          setValue(event.currentTarget.value)
        }
      />
      <Field
        type="file"
        label={HELP_COPY.file}
        hint={HELP_COPY.fileHint}
        inputRef={picked}
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        fault={problem}
      />
      <div className="acts">
        <Btn kind="main" type="submit" busy={busy}>
          {HELP_COPY.sendMessage}
        </Btn>
      </div>
    </form>
  );
}

/** Deletes a file the customer added, after asking. */
export function DeleteFile({ url, name }: { url: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function remove() {
    const yes = await ask({
      title: "Delete this file?",
      text: `${name} is removed for you and for our experts.`,
      yes: "Delete file",
      stop: true,
    });
    if (!yes) return;
    setBusy(true);
    setProblem("");
    const sent = await fetch(url, { method: "DELETE" }).catch(() => undefined);
    setBusy(false);
    if (!sent?.ok) {
      setProblem("The file was not deleted. Try again in a moment.");
      return;
    }
    toast("File deleted.");
    router.refresh();
  }
  return (
    <>
      <IconBtn
        icon="trash"
        tip="Delete"
        about={` ${name}`}
        busy={busy}
        onClick={() => void remove()}
      />
      {problem && (
        <p className="fault" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}

/** Withdraws the whole request, after asking: it deletes every message and file. */
export function Withdraw({ url }: { url: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function withdraw() {
    const yes = await ask({
      title: "Withdraw this request?",
      text: HELP_COPY.withdrawNote,
      yes: "Withdraw and delete",
      stop: true,
    });
    if (!yes) return;
    setBusy(true);
    setProblem("");
    const sent = await fetch(url, { method: "DELETE" }).catch(() => undefined);
    if (!sent?.ok) {
      setBusy(false);
      setProblem("That did not work. Try again in a moment.");
      return;
    }
    router.push("/account/help");
  }
  return (
    <>
      <Btn small busy={busy} onClick={() => void withdraw()}>
        {HELP_COPY.withdraw}
      </Btn>
      {problem && (
        <p className="fault" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}
