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
import { useId, useState, type FormEvent } from "react";
import { Button } from "../../../../components/keel/Button";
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
    <li className="keel-task keel-track-item" data-status={saved.status}>
      {task.because && <small>{task.because}</small>}
      <b id={`${id}-t`}>{task.title}</b>
      <span className="keel-muted">
        {task.who}
        {task.due ? ` · ${task.due}` : ""}
      </span>
      <p className="keel-track-state">
        <span>{STATUS_WORD[saved.status]}</span>
        {late && <span className="keel-track-late">Overdue since {saved.due}</span>}
      </p>
      <form onSubmit={submit} aria-labelledby={`${id}-t`} className="keel-track-form">
        <div className="keel-field">
          <label htmlFor={`${id}-o`}>Owner</label>
          <input
            id={`${id}-o`}
            value={values.owner ?? ""}
            maxLength={OWNER_MAX}
            autoComplete="off"
            onChange={(e) => set({ owner: e.target.value })}
          />
        </div>
        <div className="keel-field">
          <label htmlFor={`${id}-d`}>Due date</label>
          <input
            id={`${id}-d`}
            type="date"
            value={values.due ?? ""}
            min="2000-01-01"
            max="2100-12-31"
            onChange={(e) => set({ due: e.target.value || null })}
          />
        </div>
        <div className="keel-field">
          <label htmlFor={`${id}-s`}>Status</label>
          <select
            id={`${id}-s`}
            value={values.status}
            onChange={(e) => set({ status: e.target.value as TodoStatus })}
          >
            {TODO_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_WORD[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="keel-field keel-track-note">
          <label htmlFor={`${id}-n`}>Note</label>
          <textarea
            id={`${id}-n`}
            rows={2}
            value={values.note ?? ""}
            maxLength={NOTE_MAX}
            onChange={(e) => set({ note: e.target.value })}
          />
        </div>
        <div className="keel-track-actions">
          <Button variant="secondary" type="submit" aria-disabled={state === "saving"}>
            {state === "saving" ? "Saving…" : "Save"}
          </Button>
          <span role="status" className="keel-muted">
            {state === "saved" ? "Saved." : state === "same" ? "Nothing new to save." : ""}
          </span>
          {state === "failed" && (
            <span className="error" role="alert">
              {problem}
            </span>
          )}
        </div>
      </form>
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
      <p className="keel-track-sum" role="status">
        {sum.open} open · {sum.inProgress} in progress · {sum.done} done
        {sum.overdue > 0 ? ` · ${sum.overdue} overdue` : ""}
      </p>
      <div className="keel-board">
        {LANES.map((lane) => {
          const inLane = tasks.filter((t) => t.lane === lane);
          if (inLane.length === 0) return null;
          return (
            <section key={lane} aria-labelledby={`lane-${lane}`}>
              <h2 className="keel-label" id={`lane-${lane}`}>
                {lane}
              </h2>
              <ol>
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
      </div>
    </>
  );
}
