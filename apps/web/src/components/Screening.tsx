"use client";

import type { Answers, Hint } from "@aag/engine";
import { useState } from "react";
import { GROUPS, SCREENING_FACTS, tickRow, toAnswers, toTicks } from "../lib/screening";
import { Sheet } from "./Question";

interface Props {
  /** The answers given before, when the person came back to this screen. */
  previous: Answers;
  hints: readonly Hint[];
  ticked: readonly string[];
  onAnswer: (values: Answers, ticked: readonly string[]) => void;
  onBack: () => void;
}

const toggle = (list: readonly string[], item: string) =>
  list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

/** All the banned uses on one card. Most tools tick "none of these". */
export function Screening({ previous, hints, ticked, onAnswer, onBack }: Props) {
  const seen = SCREENING_FACTS.every((f) => previous[f.id] !== undefined);
  const saved = seen ? toTicks(previous, ticked) : { rows: [], unsure: [] };
  const [rows, setRows] = useState<readonly string[]>(saved.rows);
  const [unsure, setUnsure] = useState<readonly string[]>(saved.unsure);
  const [none, setNone] = useState(seen && saved.rows.length === 0 && saved.unsure.length === 0);

  return (
    <Sheet
      title="Does your tool do any of these?"
      help="The EU bans these uses, with narrow exceptions. Most tools do none of them. Tick only what yours does."
      ready={none || rows.length > 0 || unsure.length > 0}
      onSubmit={() => onAnswer(toAnswers({ rows, unsure }), rows)}
      onBack={onBack}
    >
      <label className="option none">
        <input
          type="checkbox"
          name="none"
          checked={none}
          onChange={() => {
            setNone(!none);
            setRows([]);
            setUnsure([]);
          }}
        />
        <span>
          <strong>None of these</strong>
        </span>
        <span className="keel-dot" aria-hidden="true" />
      </label>
      {GROUPS.map((group) => (
        <div className="set" key={group.factId} role="group" aria-label={group.title}>
          <p className="set-title">
            {group.title}
            <label className="unsure">
              <input
                type="checkbox"
                value={`${group.factId}.unsure`}
                checked={unsure.includes(group.factId)}
                onChange={() => {
                  setNone(false);
                  setUnsure(toggle(unsure, group.factId));
                  // "Not sure" replaces the group's ticks: both at once would say two things.
                  if (!unsure.includes(group.factId)) {
                    setRows(rows.filter((key) => !key.startsWith(`${group.factId}.`)));
                  }
                }}
              />
              I don’t know
            </label>
          </p>
          {group.rows.map(([value, label]) => {
            const key = `${group.factId}.${value}`;
            const suggested = hints.some((h) => h.factId === group.factId && h.value === value);
            return (
              <label className="option" key={value}>
                <input
                  type="checkbox"
                  name={group.factId}
                  value={key}
                  checked={rows.includes(key)}
                  onChange={() => {
                    setNone(false);
                    setRows(tickRow(rows, key));
                    // A ticked row is a known fact, so its group is no longer "not sure".
                    setUnsure(unsure.filter((id) => id !== group.factId));
                  }}
                />
                <span>
                  <strong>{label}</strong>
                  {suggested && <em className="suggested"> Suggested</em>}
                </span>
                <span className="keel-dot" aria-hidden="true" />
              </label>
            );
          })}
        </div>
      ))}
      <details className="law">
        <summary>What the law says</summary>
        {SCREENING_FACTS.map((f) => (
          <p key={f.id}>{f.why}</p>
        ))}
      </details>
    </Sheet>
  );
}
