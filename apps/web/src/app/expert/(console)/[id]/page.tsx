import { caseStore } from "@aag/db";
import { LEGAL_TEST_STEPS, PROVISIONS_2026_11 } from "@aag/engine";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { restore, ruleTitle, STEP_NAMES, view } from "../../../../lib/flow";
import { own, shared } from "../../../../lib/shared";
import { currentExpert, database } from "../../../../server/expert";
import { saveAnswers, writeDescription } from "../../actions";
import { REFERENCE_LABELS, REFERENCE_PARTS } from "../../parts";
import { day, Queue } from "../../Queue";
import { REVIEW_LABELS, ROLE_LABELS } from "../../labels";

export const metadata = { title: "Case · AI Act Guard" };

/** Parts with a fixed set of answers, so they can be compared with a test run. */
const PICKS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "expected-role": ROLE_LABELS,
  escalation: REVIEW_LABELS,
};

/** The saved answer is offered too when it is not one of the choices, so saving keeps it. */
const choices = (part: string, saved = "") =>
  saved && !Object.hasOwn(PICKS[part]!, saved) ? { ...PICKS[part], [saved]: saved } : PICKS[part]!;

const VERDICTS = {
  applies: "Applies",
  "does-not-apply": "Doesn’t apply",
  "cannot-tell": "Can’t tell yet",
} as const;

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const { id } = await params;
  const store = caseStore(await database());
  const found = await store.get(id);
  const current = found && view(restore(found.input));
  if (!found || current?.kind !== "result") notFound();
  const { result } = current;
  const flow = restore(found.input);
  const saved = new Map((await store.answers(id)).map((a) => [a.part, a]));

  return (
    <div className="expert">
      <div className="expert-grid">
        <Queue open={id} />
        <article>
          <p>
            <Link href="/expert/cases">← All cases</Link>
          </p>
          <h1>
            {found.tool} · {found.company}
          </h1>
          <p className="muted">
            Sent {day.format(found.createdAt)}. Legal content version {result.legalContentVersion}.
            {flow.link && ` Page given: ${flow.link}`}
          </p>
          <section className="card">
            <h2>Why it was sent</h2>
            <ul>
              {found.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </section>
          <section className="card">
            <h2>Description</h2>
            {found.description ? (
              <p>
                {found.description} <span className="muted">(AI-written, check it)</span>
              </p>
            ) : (
              <form action={writeDescription}>
                <input type="hidden" name="case" value={id} />
                <button type="submit" className="secondary">
                  Write one with AI
                </button>
              </form>
            )}
          </section>
          <section className="card">
            <h2>Reasoning, step by step</h2>
            <ol>
              {LEGAL_TEST_STEPS.map((step) => {
                const facts = result.memo.facts.filter((f) => f.step === step);
                const findings = result.obligations.filter(
                  (o) => o.step === step && o.verdict !== "does-not-apply",
                );
                const open = findings.filter((o) => o.verdict === "cannot-tell");
                const common = shared(open);
                return (
                  <li key={step}>
                    <h3>{STEP_NAMES[step]}</h3>
                    {facts.map((f) => (
                      <p key={f.factId}>
                        {f.question} <strong>{f.answer}</strong>
                      </p>
                    ))}
                    {common.tail.length > 0 && (
                      <p>
                        For all {open.length} open rules: {common.tail.join(" ")}
                      </p>
                    )}
                    {findings.map((o) => (
                      <div key={o.ruleId} className="finding">
                        <p>
                          <strong>
                            {VERDICTS[o.verdict]}: {ruleTitle(o.ruleId)}
                          </strong>
                          . {o.verdict === "cannot-tell" ? own(o.reason, common.tail) : o.reason}
                        </p>
                        <p className="muted small">
                          {o.citations
                            .map((c) => PROVISIONS_2026_11.find((p) => p.id === c)?.title ?? c)
                            .join("; ")}
                        </p>
                      </div>
                    ))}
                    {!facts.length && !findings.length && (
                      <p className="muted">Nothing at this step applies.</p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
          <form action={saveAnswers} className="card">
            <h2>Your reference answer</h2>
            <input type="hidden" name="case" value={id} />
            {REFERENCE_PARTS.map((part) => (
              <label key={part} className="field">
                {REFERENCE_LABELS[part]}
                {PICKS[part] ? (
                  // Keyed on the saved value: a select keeps its first default otherwise.
                  <select
                    key={saved.get(part)?.answer ?? ""}
                    name={part}
                    defaultValue={saved.get(part)?.answer ?? ""}
                  >
                    <option value="">Not given</option>
                    {Object.entries(choices(part, saved.get(part)?.answer)).map(([value, text]) => (
                      <option key={value} value={value}>
                        {text}
                      </option>
                    ))}
                  </select>
                ) : (
                  <textarea
                    name={part}
                    maxLength={4000}
                    defaultValue={saved.get(part)?.answer ?? ""}
                  />
                )}
                {saved.get(part) && (
                  <span className="muted small">
                    Saved by {saved.get(part)!.author}, {day.format(saved.get(part)!.updatedAt)}
                  </span>
                )}
              </label>
            ))}
            <button type="submit" className="primary">
              Save
            </button>
          </form>
        </article>
      </div>
    </div>
  );
}
