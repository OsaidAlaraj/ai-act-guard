"use client";

import { FULL_FACTS, FULL_RULES, LEGAL_TEST_STEPS } from "@aag/engine";
import { useActionState, useId, useState } from "react";
import { Btn, Fault, Tabs } from "../../../../brightline/ui";
import { ruleTitle, STEP_NAMES } from "../../../../lib/flow";
import { saveTestCase } from "../../actions";
import type { Fields } from "../../test-case-form";
import { REVIEW_LABELS, ROLE_LABELS, VERDICT_LABELS } from "../../labels";

const TABS = [
  ["tool", "The tool"],
  ["answers", "Customer answers"],
  ["reference", "Reference answer"],
] as const;
type Tab = (typeof TABS)[number][0];

/** A select whose empty choice means "not given". */
function Choice({
  name,
  label,
  fields,
  options,
}: {
  name: string;
  label: string;
  fields: Fields;
  options: Readonly<Record<string, string>>;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} name={name} defaultValue={fields[name] ?? ""}>
        <option value="">Not given</option>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TestCaseForm({ id, fields }: { id: string; fields: Fields }) {
  const [state, action, pending] = useActionState(saveTestCase, {
    problem: "",
    fields,
    attempt: 0,
  });
  const held = state.fields;
  // Every part stays in the form and is sent together; the tabs only choose which one shows.
  const [tab, setTab] = useState<Tab>("tool");
  const filled = (prefix: string, ids: readonly string[]) =>
    ids.some((each) => held[`${prefix}${each}`]);
  const text = (name: string, label: string, limit: number, rows = 3) => (
    <div className="field">
      <label htmlFor={`tc-${name}`}>{label}</label>
      <textarea
        id={`tc-${name}`}
        name={name}
        maxLength={limit}
        rows={rows}
        defaultValue={held[name] ?? ""}
      />
    </div>
  );

  return (
    // A new key re-fills the form with what was typed: React empties it after each submit.
    <form
      className="tcase"
      action={action}
      key={state.attempt}
      // The only required field is on the first tab, so that is where a missing one is shown.
      onInvalidCapture={() => setTab("tool")}
    >
      <input type="hidden" name="case" value={id} />
      <Tabs label="Test case" tabs={TABS} value={tab} onChange={setTab} />
      <section
        className="stack"
        id="panel-tool"
        role="tabpanel"
        aria-labelledby="tab-tool"
        hidden={tab !== "tool"}
      >
        <div className="field">
          <label htmlFor="tc-title">Title</label>
          <input
            id="tc-title"
            name="title"
            required
            maxLength={200}
            defaultValue={held.title ?? ""}
          />
        </div>
        <p className="hint">Give a link, a description or a document.</p>
        <div className="field">
          <label htmlFor="tc-link">Link to a public product page</label>
          <input
            id="tc-link"
            name="link"
            type="url"
            maxLength={2000}
            defaultValue={held.link ?? ""}
          />
        </div>
        {text("description", "Invented description", 8000)}
        {text("document", "Text of an invented document", 8000)}
      </section>

      <section
        className="stack"
        id="panel-answers"
        role="tabpanel"
        aria-labelledby="tab-answers"
        hidden={tab !== "answers"}
      >
        <p>What the invented company would answer. Leave blank what it would never be asked.</p>
        {LEGAL_TEST_STEPS.map((step) => {
          const facts = FULL_FACTS.filter((f) => f.step === step);
          if (!facts.length) return null;
          const ids = facts.map((f) => f.id);
          return (
            <details key={step} open={filled("fact.", ids)}>
              <summary>{STEP_NAMES[step]}</summary>
              {facts.map((fact) => (
                <Choice
                  key={fact.id}
                  name={`fact.${fact.id}`}
                  label={fact.question}
                  fields={held}
                  options={Object.fromEntries(fact.options.map((o) => [o.value, o.label]))}
                />
              ))}
            </details>
          );
        })}
      </section>

      <section
        className="stack"
        id="panel-reference"
        role="tabpanel"
        aria-labelledby="tab-reference"
        hidden={tab !== "reference"}
      >
        <p>What you expect. Only what you fill in is compared.</p>
        <Choice name="role" label="Expected role" fields={held} options={ROLE_LABELS} />
        <Choice name="review" label="Expected review level" fields={held} options={REVIEW_LABELS} />
        <p>
          Mark every rule you expect to apply or stay open. If you mark any, the unmarked ones are
          expected not to apply.
        </p>
        {LEGAL_TEST_STEPS.map((step) => {
          const rules = FULL_RULES.filter((r) => r.step === step);
          if (!rules.length) return null;
          const ids = rules.map((r) => r.id);
          return (
            <details key={step} open={filled("finding.", ids)}>
              <summary>{STEP_NAMES[step]}: rules</summary>
              {rules.map((rule) => (
                <Choice
                  key={rule.id}
                  name={`finding.${rule.id}`}
                  label={ruleTitle(rule.id)}
                  fields={held}
                  options={VERDICT_LABELS}
                />
              ))}
            </details>
          );
        })}
        {text("articles", "Articles that must be cited, such as AIA-Art26", 2000, 2)}
        {text("notes", "Notes", 8000)}
      </section>

      <Fault>{state.problem}</Fault>
      <div className="acts">
        <Btn kind="main" type="submit" busy={pending}>
          Save test case
        </Btn>
        {TABS.findIndex(([t]) => t === tab) < TABS.length - 1 && (
          <Btn onClick={() => setTab(TABS[TABS.findIndex(([t]) => t === tab) + 1]![0])}>
            Next: {TABS[TABS.findIndex(([t]) => t === tab) + 1]![1]}
          </Btn>
        )}
      </div>
    </form>
  );
}
