"use client";

import { FULL_FACTS, FULL_RULES, LEGAL_TEST_STEPS } from "@aag/engine";
import { useActionState, useState } from "react";
import { Btn, Fault, Field, Tabs } from "../../../../brightline/ui";
import { answerText } from "../../../../lib/copy";
import { ruleTitle, STEP_NAMES } from "../../../../lib/flow";
import { saveTestCase } from "../../actions";
import type { Fields } from "../../test-case-form";
import { REVIEW_LABELS, ROLE_LABELS, VERDICT_LABELS } from "../../labels";

const TABS = [
  ["case", "The tool"],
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
  none = "Not given",
}: {
  name: string;
  label: string;
  fields: Fields;
  options: Readonly<Record<string, string>> | readonly (readonly [string, string])[];
  none?: string;
}) {
  const entries = Array.isArray(options) ? options : Object.entries(options);
  return (
    <Field as="select" label={label} name={name} defaultValue={fields[name] ?? ""}>
      <option value="">{none}</option>
      {entries.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </Field>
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
  const [tab, setTab] = useState<Tab>("case");
  const filled = (prefix: string, ids: readonly string[]) =>
    ids.some((each) => held[`${prefix}${each}`]);
  const count = (prefix: string, ids: readonly string[]) =>
    ids.filter((each) => held[`${prefix}${each}`]).length;
  const text = (name: string, label: string, limit: number, rows = 3, hint?: string) => (
    <Field
      as="textarea"
      label={label}
      hint={hint}
      name={name}
      maxLength={limit}
      rows={rows}
      defaultValue={held[name] ?? ""}
    />
  );

  return (
    // A new key re-fills the form with what was typed: React empties it after each submit.
    <form
      action={action}
      key={state.attempt}
      className="tcase"
      // The only required field is on the first tab, so that is where a missing one is shown.
      onInvalidCapture={() => setTab("case")}
    >
      <input type="hidden" name="case" value={id} />
      <Tabs label="Parts of the test case" tabs={TABS} value={tab} onChange={setTab} />
      <div
        role="tabpanel"
        id="panel-case"
        aria-labelledby="tab-case"
        className="stack"
        hidden={tab !== "case"}
      >
        <Field
          label="Title"
          name="title"
          required
          maxLength={200}
          defaultValue={held.title ?? ""}
        />
        <p className="hint">Give a link, a description or a document.</p>
        <Field
          label="Link to a public product page"
          name="link"
          type="url"
          maxLength={2000}
          defaultValue={held.link ?? ""}
        />
        {text("description", "Invented description", 8000, 4, "Use an invented company.")}
        {text("document", "Text of an invented document", 8000, 4)}
      </div>

      <div
        role="tabpanel"
        id="panel-answers"
        aria-labelledby="tab-answers"
        className="stack"
        hidden={tab !== "answers"}
      >
        <p>
          What the invented company would answer. Leave blank what it would never be asked: a
          question left open is answered “I don’t know”.
        </p>
        {LEGAL_TEST_STEPS.map((step) => {
          const facts = FULL_FACTS.filter((f) => f.step === step);
          if (!facts.length) return null;
          const ids = facts.map((f) => f.id);
          return (
            <details key={step} open={filled("fact.", ids)}>
              <summary>
                {STEP_NAMES[step]} ({count("fact.", ids)} of {ids.length})
              </summary>
              <div className="stack">
                {facts.map((fact) => (
                  <Choice
                    key={fact.id}
                    name={`fact.${fact.id}`}
                    label={fact.question}
                    fields={held}
                    options={fact.options.map(
                      (o) => [o.value, answerText(fact.id, o).title] as const,
                    )}
                    none="Not scripted"
                  />
                ))}
              </div>
            </details>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="panel-reference"
        aria-labelledby="tab-reference"
        className="stack"
        hidden={tab !== "reference"}
      >
        <p>
          What you expect. Only what you fill in is compared. If you mark any rule, the unmarked
          ones are expected not to apply.
        </p>
        <div className="pair">
          <Choice name="role" label="Expected role" fields={held} options={ROLE_LABELS} />
          <Choice
            name="review"
            label="Expected review level"
            fields={held}
            options={REVIEW_LABELS}
          />
        </div>
        {LEGAL_TEST_STEPS.map((step) => {
          const rules = FULL_RULES.filter((r) => r.step === step);
          if (!rules.length) return null;
          const ids = rules.map((r) => r.id);
          return (
            <details key={step} open={filled("finding.", ids)}>
              <summary>
                {STEP_NAMES[step]}: rules ({count("finding.", ids)})
              </summary>
              <div className="pair">
                {rules.map((rule) => (
                  <Choice
                    key={rule.id}
                    name={`finding.${rule.id}`}
                    label={ruleTitle(rule.id)}
                    fields={held}
                    options={VERDICT_LABELS}
                    none="Not expected"
                  />
                ))}
              </div>
            </details>
          );
        })}
        {text(
          "articles",
          "Articles that must be cited",
          2000,
          2,
          "Such as AIA-Art26, Article 6(2)",
        )}
        {text("notes", "Notes", 8000)}
      </div>

      <Fault>{state.problem}</Fault>
      <div className="acts">
        <Btn kind="main" type="submit" busy={pending}>
          Save test case
        </Btn>
      </div>
    </form>
  );
}
