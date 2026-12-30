"use client";
// The expert's side of a help request: moving it along, and replying with a message or a file.

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { fileProblem } from "../../components/help/problems";
import { Btn, Fault, Field, ask, toast } from "../../brightline/ui";
import { HELP_COPY } from "../../lib/help";

const json = { "content-type": "application/json" };

/** Accepts, starts or delivers a request. Delivering asks first: it closes the thread. */
export function StepButton({
  url,
  status,
  words,
}: {
  url: string;
  status: "accepted" | "in-progress" | "delivered";
  words: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function run() {
    if (busy) return;
    if (
      status === "delivered" &&
      !(await ask({
        title: "Mark as delivered?",
        text: "The customer can no longer send messages, and files are removed after 90 days.",
        yes: "Mark delivered",
      }))
    ) {
      return;
    }
    setBusy(true);
    setProblem("");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: json,
        body: JSON.stringify({ status }),
      });
      if (!response.ok) setProblem("That did not work. Try again in a moment.");
      else router.refresh();
    } catch {
      setProblem("That did not work. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="acts">
      <Btn kind="main" busy={busy} onClick={() => void run()}>
        {words}
      </Btn>
      <Fault>{problem}</Fault>
    </div>
  );
}

/** One message and one file, sent to the customer's request. */
export function ReplyForm({ messages, files }: { messages: string; files: string }) {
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
          return;
        }
        if (picked.current) picked.current.value = "";
      }
      toast("Reply sent.");
      router.refresh();
    } catch {
      setProblem("The message could not be sent. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={(e) => void submit(e)}>
      <Field
        as="textarea"
        rows={4}
        maxLength={4000}
        label={HELP_COPY.yourReply}
        value={value}
        onChange={(event: { currentTarget: HTMLTextAreaElement }) =>
          setValue(event.currentTarget.value)
        }
      />
      <Field
        label={HELP_COPY.file}
        hint={HELP_COPY.fileHint}
        type="file"
        inputRef={picked}
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      />
      <Fault>{problem}</Fault>
      <div className="acts">
        <Btn kind="main" type="submit" busy={busy}>
          {HELP_COPY.sendReply}
        </Btn>
      </div>
    </form>
  );
}
