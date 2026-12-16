"use client";

import { FULL_FACTS, FULL_RULES, LEGAL_TEST_STEPS } from "@aag/engine";
import { useActionState } from "react";
import { ruleTitle, STEP_NAMES } from "../../../../lib/flow";
import { saveTestCase } from "../../actions";
import type { Fields } from "../../test-case-form";
import { REVIEW_LABELS, ROLE_LABELS, VERDICT_LABELS } from "../../labels";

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
  return (
    <label className="field">
      {label}
      <select name={name} defaultValue={fields[name] ?? ""}>
        <option value="">Not given</option>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export function TestCaseForm({ id, fields }: { id: string; fields: Fields }) {
  const [state, action, pending] = useActionState(saveTestCase, {
    problem: "",
    fields,
    attempt: 0,
  });
  const held = state.fields;
  const filled = (prefix: string, ids: readonly string[]) =>
    ids.some((each) => held[`${prefix}${each}`]);
  const text = (name: string, label: string, limit: number, rows = 3) => (
    <label className="field">
      {label}
      <textarea name={name} maxLength={limit} rows={rows} defaultValue={held[name] ?? ""} />
    </label>
  );

  return (
    // A new key re-fills the form with what was typed: React empties it after each submit.
    <form action={action} key={state.attempt}>
      <input type="hidden" name="case" value={id} />
      <section className="card">
        <h2>The tool</h2>
        <label className="field">
          Title
          <input name="title" required maxLength={200} defaultValue={held.title ?? ""} />
        </label>
        <p className="muted small">Give a link, a description or a document.</p>
        <label className="field">
          Link to a public product page
          <input name="link" type="url" maxLength={2000} defaultValue={held.link ?? ""} />
        </label>
        {text("description", "Invented description", 8000)}
        {text("document", "Text of an invented document", 8000)}
      </section>

      <section className="card">
        <h2>Scripted customer</h2>
        <p className="muted small">
          What the invented company would answer. Leave blank what it would never be asked.
        </p>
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

      <section className="card">
        <h2>Reference answer</h2>
        <p className="muted small">What you expect. Only what you fill in is compared.</p>
        <Choice name="role" label="Expected role" fields={held} options={ROLE_LABELS} />
        <Choice name="review" label="Expected review level" fields={held} options={REVIEW_LABELS} />
        <p className="muted small">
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

      {state.problem && (
        <p className="error" role="alert">
          {state.problem}
        </p>
      )}
      <button type="submit" className="primary" disabled={pending}>
        Save test case
      </button>
    </form>
  );
}
