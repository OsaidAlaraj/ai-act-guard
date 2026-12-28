"use client";

import { LEGAL_TEST_STEPS, type LegalTestStep } from "@aag/engine";
import { useEffect, useRef, useState } from "react";
import { keepsCopy, setKeepCopy } from "../lib/check-id";
import { factById, type Flow } from "../lib/flow";
import { AnswerList } from "./AnswerList";
import { Button } from "./keel/Button";

/** All three groups are on screen, so nothing is confirmed unseen. A new legal-test step must be placed here. */
const SECTION: Record<LegalTestStep, string> = {
  start: "Basics",
  prohibited: "Basics",
  role: "Basics",
  "high-risk": "Risk level",
  exemption: "Risk level",
  transparency: "Transparency",
  literacy: "Transparency",
  verdict: "Transparency",
};

interface Props {
  flow: Flow;
  onChange: (id: string) => void;
  onConfirm: () => void;
}

export function CheckPanel({ flow, onChange, onConfirm }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const [keep, setKeep] = useState(keepsCopy);
  const names = [...new Set(LEGAL_TEST_STEPS.map((step) => SECTION[step]))];
  const groups = names.flatMap((name) => {
    const ids = flow.order.filter((id) => SECTION[factById(id)!.step] === name);
    return ids.length === 0 ? [] : [{ name, ids }];
  });
  return (
    <section className="sheet swap">
      <div className="sheet-body">
        <h1 ref={heading} tabIndex={-1}>
          Check your answers
        </h1>
        <p className="help">Your result is built from these. Change any that are wrong.</p>
        {groups.map(({ name, ids }) => (
          <section key={name} className="keel-group" aria-label={name}>
            <h2 className="keel-label">{name}</h2>
            <AnswerList flow={flow} ids={ids} onChange={onChange} />
          </section>
        ))}
        <label className="keep-copy">
          <input
            type="checkbox"
            checked={keep}
            onChange={(event) => {
              setKeep(event.target.checked);
              setKeepCopy(event.target.checked);
            }}
          />
          <span>
            Let our experts keep a copy of this result: your answers, company and tool name, page
            address and quoted words.
          </span>
        </label>
      </div>
      <div className="actions">
        <Button variant="primary" onClick={onConfirm}>
          Looks right, show my result
        </Button>
      </div>
    </section>
  );
}
