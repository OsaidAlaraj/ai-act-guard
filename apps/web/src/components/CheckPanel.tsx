"use client";

import { LEGAL_TEST_STEPS, type LegalTestStep } from "@aag/engine";
import { useEffect, useRef } from "react";
import { factById, type Flow } from "../lib/flow";
import { AnswerList } from "./AnswerList";
import { Tabs } from "./Tabs";

/** Three tabs fit one line on any screen. A new legal-test step must be placed here. */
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
  section: string;
  onSection: (id: string) => void;
}

export function CheckPanel({ flow, onChange, onConfirm, section, onSection }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const names = [...new Set(LEGAL_TEST_STEPS.map((step) => SECTION[step]))];
  const tabs = names.flatMap((name) => {
    const ids = flow.order.filter((id) => SECTION[factById(id)!.step] === name);
    if (ids.length === 0) return [];
    const content = <AnswerList flow={flow} ids={ids} onChange={onChange} />;
    // An id with a space would split in two inside aria-labelledby.
    return [{ id: name.replaceAll(" ", "-"), label: name, content }];
  });
  const active = tabs.some((t) => t.id === section) ? section : (tabs[0]?.id ?? "");
  return (
    <section className="sheet swap">
      <div className="sheet-body">
        <h1 ref={heading} tabIndex={-1}>
          Check your answers
        </h1>
        <p className="help">Your result is built from these. Change any that are wrong.</p>
        <Tabs label="Sections" tabs={tabs} active={active} onSelect={onSection} />
      </div>
      <div className="actions">
        <button type="button" className="primary" onClick={onConfirm}>
          Looks right, show my result
        </button>
      </div>
    </section>
  );
}
