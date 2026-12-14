"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { factById, type Flow } from "../lib/flow";

const ROLES: Readonly<Record<string, string>> = {
  provider: "Provider",
  deployer: "Deployer",
  both: "Provider and deployer",
};

/** The card the entry form turns into. It fills as answers land. */
export function PersonaCard({ flow }: { flow: Flow }) {
  const role = ROLES[flow.answers.role ?? ""];
  return (
    <m.aside
      layoutId="card"
      className="card arrives"
      aria-label="Your persona"
      transition={{ duration: 0.8, ease: "easeOut" }}
    >
      <p className="muted">Company</p>
      <h2 style={{ overflowWrap: "anywhere" }}>{flow.company}</h2>
      <p className="muted">Tool</p>
      <h2 style={{ overflowWrap: "anywhere" }}>{flow.tool}</h2>
      {flow.link && (
        <p className="muted" style={{ overflowWrap: "anywhere" }}>
          {flow.link}
        </p>
      )}
      <AnimatePresence>
        {role && (
          <m.p
            key={role}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <strong>{role}</strong>
          </m.p>
        )}
      </AnimatePresence>
      <details>
        <summary>What you told us ({flow.order.length})</summary>
        <ul className="facts">
          <AnimatePresence initial={false}>
            {flow.order.map((id) => {
              const fact = factById(id)!;
              const label = fact.options.find((o) => o.value === flow.answers[id])?.label;
              return (
                <m.li
                  key={id}
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                >
                  <span>{fact.question}</span>
                  {label}
                </m.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </details>
    </m.aside>
  );
}
