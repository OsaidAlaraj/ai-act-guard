"use client";

import { useState } from "react";
import { roleName, screens, type Flow } from "../lib/flow";
import { AnswerList } from "./AnswerList";
import { Modal } from "./Modal";

/** The answers so far, in a panel at the side. */
export function Answers({ flow, onChange }: { flow: Flow; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const role = roleName(flow.answers);
  return (
    <>
      <button type="button" className="pill" onClick={() => setOpen(true)}>
        Your answers <span className="count">{screens(flow.order).length}</span>
      </button>
      <Modal open={open} kind="drawer" title="Your answers" onClose={() => setOpen(false)}>
        <p className="who">
          <strong>{flow.tool}</strong>
          <span className="muted">
            {flow.company}
            {role && ` · ${role}`}
          </span>
          {flow.link && <span className="muted">{flow.link}</span>}
        </p>
        {flow.order.length === 0 ? (
          <p className="muted">Nothing answered yet.</p>
        ) : (
          <AnswerList
            flow={flow}
            ids={flow.order}
            onChange={(id) => {
              setOpen(false);
              onChange(id);
            }}
          />
        )}
      </Modal>
    </>
  );
}
