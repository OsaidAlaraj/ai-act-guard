"use client";

import { adds, answerText } from "../lib/copy";
import { factById, hintFor, type Flow } from "../lib/flow";
import { GROUPS, SCREENING, screenOf, toTicks } from "../lib/screening";

/** What the person answered on the banned-use screen, in one line each. */
function ticked(flow: Flow): string[] {
  const { rows, unsure } = toTicks(flow.answers, flow.ticked);
  const lines = GROUPS.flatMap((g) =>
    g.rows.filter(([v]) => rows.includes(`${g.factId}.${v}`)).map(([, label]) => label),
  );
  const open = GROUPS.filter((g) => unsure.includes(g.factId)).map(
    (g) => `I don’t know: ${g.title}`,
  );
  return lines.length + open.length ? [...lines, ...open] : ["None of the banned uses"];
}

/** Answered questions, each with its own Change button. */
export function AnswerList({
  flow,
  ids,
  onChange,
}: {
  flow: Flow;
  ids: readonly string[];
  onChange: (id: string) => void;
}) {
  const screened = ids.find((id) => screenOf(id) === SCREENING);
  return (
    <ul className="facts">
      {ids
        .filter((id) => screenOf(id) !== SCREENING || id === screened)
        .map((id) => {
          const fact = factById(id)!;
          const chosen = fact.options.find((o) => o.value === flow.answers[id])!;
          const group = id === screened;
          const question = group ? "Banned uses" : fact.question;
          const hint = group ? undefined : hintFor(flow, id);
          const other =
            hint && hint.value !== chosen.value
              ? fact.options.find((o) => o.value === hint.value)
              : undefined;
          return (
            <li key={id}>
              <div>
                <span>{question}</span>
                {group ? (
                  ticked(flow).map((line) => <strong key={line}>{line}</strong>)
                ) : (
                  <>
                    <strong>{answerText(id, chosen).title}</strong>
                    {adds(answerText(id, chosen)) && <span>{answerText(id, chosen).detail}</span>}
                  </>
                )}
                {other && (
                  <span>
                    AI suggestion: {answerText(id, other).title}, from “{hint!.quote}”
                  </span>
                )}
              </div>
              <button
                type="button"
                className="secondary"
                aria-label={`Change: ${question}`}
                onClick={() => onChange(id)}
              >
                Change
              </button>
            </li>
          );
        })}
    </ul>
  );
}
