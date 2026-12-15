"use client";

import { answerText } from "../lib/copy";
import { factById, roleName, type Flow } from "../lib/flow";

/** Who is being checked, as a pill that opens to the answers so far. */
export function PersonaCard({ flow }: { flow: Flow }) {
  const role = roleName(flow.answers);
  return (
    <aside className="persona" aria-label="Your persona">
      <details
        // Closed on Escape or when focus leaves, so it never covers what has focus.
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !event.currentTarget.open) return;
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}
      >
        <summary>
          <strong>{flow.tool}</strong>
          <span>What you told us ({flow.order.length})</span>
        </summary>
        <div className="panel" tabIndex={0} role="group" aria-label="Your answers">
          <p className="label">{flow.company}</p>
          {role && <strong>{role}</strong>}
          {flow.link && <p className="muted">{flow.link}</p>}
          <ul className="facts">
            {flow.order.map((id) => {
              const fact = factById(id)!;
              return (
                <li key={id}>
                  <span>{fact.question}</span>
                  {
                    answerText(
                      id,
                      fact.options.find((o) => o.value === flow.answers[id])!,
                    ).title
                  }
                </li>
              );
            })}
          </ul>
        </div>
      </details>
    </aside>
  );
}
