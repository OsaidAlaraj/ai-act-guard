"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { splitGlossed, type Gloss as GlossData } from "./model";

/**
 * A legal term with its definition from the knowledge base. Shown on hover and on keyboard focus,
 * stays open while the pointer is over it, and Escape closes it. The dotted underline marks the
 * term, so colour is never the only cue.
 */
export function Gloss({ gloss }: { gloss: GlossData }) {
  const id = useId();
  const [closed, setClosed] = useState(false);
  const reopen = () => setClosed(false);
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") setClosed(true);
  }
  return (
    <span
      className="keel-gloss"
      data-closed={closed || undefined}
      onMouseLeave={reopen}
      onKeyDown={onKeyDown}
    >
      <button type="button" className="keel-gloss-term" aria-describedby={id} onBlur={reopen}>
        {gloss.term}
      </button>
      <span role="tooltip" id={id} className="keel-gloss-tip">
        <b>{gloss.term}</b>: {gloss.text}
        <small>
          {gloss.label} · {gloss.binding ? "binding" : "guidance"}
        </small>
      </span>
    </span>
  );
}

/** Text with its legal terms glossed. The text is rendered as text, never as markup. */
export function Glossed({ text }: { text: string }): ReactNode {
  return splitGlossed(text).map((piece, i) =>
    typeof piece === "string" ? piece : <Gloss key={i} gloss={piece} />,
  );
}
