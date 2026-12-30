"use client";

import {
  NOTE_MAX,
  OWNER_MAX,
  TODO_STATUSES,
  isOverdue,
  summarizeTodos,
  type TodoStatus,
  type TodoValues,
} from "@aag/engine";
import { useId, useState, type ChangeEvent, type FormEvent } from "react";
import { Btn, Fault, Field } from "../../../../brightline/ui";
import { splitTask } from "../../../../components/ResultScreen";
import { LANES, type Lane } from "../../../../components/report/model";

export interface TrackedTask {
  readonly key: string;
  readonly title: string;
  readonly lane: Lane;
  readonly due: string;
  readonly who: string;
  readonly because: string;
}
export interface Recorded extends TodoValues {
  readonly key: string;
}

const STATUS_WORD: Record<TodoStatus, string> = {
  open: "Open",
  "in-progress": "In progress",
  done: "Done",
};
const BLANK: TodoValues = { owner: null, due: null, status: "open", note: null };

/** One to-do: its fields, one Save, and a polite message saying what happened. */
function Item({
  reportId,
  task,
  start,
  today,
  onSaved,
}: {
  reportId: string;
  task: TrackedTask;
  start: TodoValues;
  today: string;
  onSaved: (values: TodoValues) => void;
}) {
  const id = useId();
  const [values, setValues] = useState(start);
  const [saved, setSaved] = useState(start);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "same" | "failed">("idle");
  const [problem, setProblem] = useState("");
  const [open, setOpen] = useState(false);
  const late = isOverdue(saved, today);
  const changed = JSON.stringify(values) !== JSON.stringify(saved);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "saving") return;
    // Save stays pressable so keyboard focus is never lost; with nothing new it only says so.
    if (!changed) {
      setState("same");
      return;
    }
    setState("saving");
    const sent = values;
    const response = await fetch("/api/account/todos", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ report: reportId, key: task.key, ...sent }),
    }).catch(() => undefined);
    if (response?.ok) {
      const next = (await response.json()) as TodoValues;
      const kept = {
        owner: next.owner,
        due: next.due,
        status: next.status,
        note: next.note,
      };
      // Words typed while the save was on its way stay; only an untouched form takes the reply.
      setValues((now) => (now === sent ? kept : now));
      setSaved(kept);
      onSaved(kept);
      setState("saved");
      return;
    }
    const said =
      response?.status === 400 ? await response.json().catch(() => undefined) : undefined;
    setProblem(
      typeof said?.error === "string"
        ? said.error
        : "It could not be saved. Check your connection and try again.",
    );
    setState("failed");
  }

  const set = (patch: Partial<TodoValues>) => {
    setValues({ ...values, ...patch });
    if (state !== "saving") setState("idle");
  };

  return (
    <li className="todo" data-status={saved.status} data-open={open || undefined}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-in`}
          onClick={() => setOpen(!open)}
        >
          <i className="todo-ink" aria-hidden="true" />
          <span className="todo-t">{splitTask(task.title).first}</span>
          <span className="todo-s">{STATUS_WORD[saved.status]}</span>
          <span className="todo-o">{saved.owner ?? "No owner"}</span>
          <span className="todo-d">
            {saved.due ? (
              <>
                {late && <b>Late: </b>}
                {saved.due}
              </>
            ) : (
              task.due || "No date"
            )}
          </span>
        </button>
      </h2>
      {open && (
        <div className="todo-in" id={`${id}-in`}>
          <form onSubmit={submit} noValidate>
            <div className="pair">
              <Field
                label="Owner"
                maxLength={OWNER_MAX}
                autoComplete="off"
                value={values.owner ?? ""}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  set({ owner: e.currentTarget.value })
                }
              />
              <Field
                label="Due date"
                type="date"
                min="2000-01-01"
                max="2100-12-31"
                value={values.due ?? ""}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  set({ due: e.currentTarget.value || null })
                }
              />
            </div>
            <fieldset className="seg-field">
              <legend>Status</legend>
              <div className="seg">
                {TODO_STATUSES.map((st) => (
                  <label key={st}>
                    <input
                      type="radio"
                      name={`${id}-s`}
                      checked={values.status === st}
                      onChange={() => set({ status: st })}
                    />
                    <span>{STATUS_WORD[st]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field
              as="textarea"
              rows={3}
              label="Note"
              maxLength={NOTE_MAX}
              value={values.note ?? ""}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                set({ note: e.currentTarget.value })
              }
            />
            <Fault>{state === "failed" ? problem : ""}</Fault>
            <div className="acts">
              <Btn kind="main" type="submit" busy={state === "saving"}>
                {state === "saving" ? "Saving…" : "Save"}
              </Btn>
              <span role="status" className="hint">
                {state === "saved" ? "Saved." : state === "same" ? "Nothing new to save." : ""}
              </span>
            </div>
          </form>
          <dl className="task-facts">
            <div>
              <dt>Who</dt>
              <dd>{task.who}</dd>
            </div>
            {task.because && (
              <div>
                <dt>Because of</dt>
                <dd>{task.because}</dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </li>
  );
}

/** The report's to-dos by lane, with a count line that is words, not a score. */
export function Tracker({
  reportId,
  today,
  tasks,
  stored,
}: {
  reportId: string;
  today: string;
  tasks: readonly TrackedTask[];
  stored: readonly Recorded[];
}) {
  const [recorded, setRecorded] = useState<Record<string, TodoValues>>(() =>
    Object.fromEntries(stored.map(({ key, ...values }) => [key, values])),
  );
  // Only to-dos still in the report count: a note for a step the report no longer has is not shown.
  const touched = tasks.flatMap((t) => (recorded[t.key] ? [recorded[t.key]!] : []));
  const sum = summarizeTodos(tasks.length, touched, today);

  if (tasks.length === 0) {
    return <p>This report has no steps to track.</p>;
  }
  return (
    <>
      <p className="lead" role="status">
        {sum.done} of {sum.total} done, {sum.inProgress} in progress, {sum.open} open
        {sum.overdue > 0 ? `, ${sum.overdue} late` : ""}.
      </p>
      <div className="lanes-done" aria-hidden="true">
        {tasks.map((t) => (
          <i key={t.key} data-status={(recorded[t.key] ?? BLANK).status} />
        ))}
      </div>
      {LANES.map((lane) => {
        const inLane = tasks.filter((t) => t.lane === lane);
        if (inLane.length === 0) return null;
        return (
          <section key={lane} aria-labelledby={`lane-${lane}`}>
            <h2 id={`lane-${lane}`}>{lane}</h2>
            <ol className="todo-list">
              {inLane.map((t) => (
                <Item
                  key={t.key}
                  reportId={reportId}
                  task={t}
                  start={recorded[t.key] ?? BLANK}
                  today={today}
                  onSaved={(values) => setRecorded((r) => ({ ...r, [t.key]: values }))}
                />
              ))}
            </ol>
          </section>
        );
      })}
    </>
  );
}
