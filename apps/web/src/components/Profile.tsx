"use client";

import { useId, useState, type FormEvent } from "react";
import type { Flow } from "../lib/flow";
import { profile, type ProfileRow } from "../lib/profile";

interface Props {
  flow: Flow;
  /** At the checkpoint the card asks "Is this you?" and every line can be edited. */
  onEdit?: ((factId: string) => void) | undefined;
  onRename?: ((names: { company: string; tool: string }) => void) | undefined;
}

function Names({ flow, onRename }: Pick<Props, "flow" | "onRename">) {
  const [open, setOpen] = useState(false);
  const id = useId();
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: "company" | "tool") => String(data.get(name)).trim() || flow[name];
    onRename!({ company: text("company"), tool: text("tool") });
    setOpen(false);
  }
  if (open) {
    return (
      <form className="names" onSubmit={save}>
        <label htmlFor={`${id}-c`}>Company</label>
        <input id={`${id}-c`} name="company" defaultValue={flow.company} maxLength={80} autoFocus />
        <label htmlFor={`${id}-t`}>Tool</label>
        <input id={`${id}-t`} name="tool" defaultValue={flow.tool} maxLength={80} />
        <button type="submit" className="secondary">
          Save names
        </button>
      </form>
    );
  }
  return (
    <p className="who">
      <span className="name">{flow.company}</span>
      <span className="muted">{flow.tool}</span>
      {onRename && (
        <button
          type="button"
          className="edit"
          aria-label="Edit names"
          onClick={() => setOpen(true)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4" />
          </svg>
        </button>
      )}
    </p>
  );
}

export function Profile({ flow, onEdit, onRename }: Props) {
  const { company, tool } = profile(flow);
  const list = (title: string, rows: readonly ProfileRow[]) =>
    rows.length > 0 && (
      <>
        <h3>{title}</h3>
        <dl>
          {rows.map((row) => (
            <div key={row.id} data-state={row.state}>
              <dt>{row.label}</dt>
              <dd>
                {row.value}
                {row.state === "suggested" && <em className="suggested">Unconfirmed</em>}
              </dd>
              {onEdit && flow.answers[row.id] !== undefined && (
                <dd>
                  <button
                    type="button"
                    className="edit"
                    aria-label={`Edit ${row.label}`}
                    onClick={() => onEdit(row.id)}
                  >
                    Edit
                  </button>
                </dd>
              )}
            </div>
          ))}
        </dl>
      </>
    );
  return (
    <aside className="profile" aria-label="Your profile" data-check={onEdit ? "" : undefined}>
      <h2>{onEdit ? "Is this you?" : "Your profile"}</h2>
      {/* A new key off the checkpoint closes a half-filled form, which could not be saved there. */}
      <Names key={onRename ? "edit" : "view"} flow={flow} onRename={onRename} />
      {list("Company", company)}
      {list("Tool", tool)}
      {!company.length && !tool.length && <p className="muted small">Fills in as you answer.</p>}
    </aside>
  );
}
