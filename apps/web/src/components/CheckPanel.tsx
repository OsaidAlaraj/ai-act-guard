"use client";

import { LEGAL_TEST_STEPS } from "@aag/engine";
import { useEffect, useRef } from "react";
import { STEP_NAMES, factById, type Flow } from "../lib/flow";
import { AnswerList } from "./AnswerList";
import { Tabs } from "./Tabs";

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
  const tabs = LEGAL_TEST_STEPS.flatMap((step) => {
    const ids = flow.order.filter((id) => factById(id)!.step === step);
    if (ids.length === 0) return [];
    const content = <AnswerList flow={flow} ids={ids} onChange={onChange} />;
    return [{ id: step, label: STEP_NAMES[step], content }];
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
