import { caseStore } from "@aag/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { restore, view } from "../../../../lib/flow";
import { currentExpert, database } from "../../../../server/expert";
import { markAnswered, saveAnswers } from "../../actions";
import { ANSWERED, CHANGED, CONTACT } from "../../case-state";
import { DescribeForm } from "../../DescribeForm";
import { SavedNote, UnsavedGuard } from "../../Unsaved";
import { configuredModel } from "../../../../server/model";
import { NoteField } from "../../NoteField";
import { REFERENCE_LABELS, REFERENCE_PARTS } from "../../parts";
import { day, Queue } from "../../Queue";
import { Reasoning } from "../../Reasoning";
import { expertReason, REVIEW_LABELS, ROLE_LABELS } from "../../labels";

export const metadata = { title: "Case" };

const time = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

const mailto = (email: string) => `mailto:${encodeURIComponent(email).replace("%40", "@")}`;

/** Parts with a fixed set of answers, so they can be compared with a test run. */
const PICKS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "expected-role": ROLE_LABELS,
  escalation: REVIEW_LABELS,
};

/** The saved answer is offered too when it is not one of the choices, so saving keeps it. */
const choices = (part: string, saved = "") =>
  saved && !Object.hasOwn(PICKS[part]!, saved) ? { ...PICKS[part], [saved]: saved } : PICKS[part]!;

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const { id } = await params;
  const store = caseStore(await database());
  const found = await store.get(id);
  const current = found && view(restore(found.input));
  if (!found || current?.kind !== "result") notFound();
  const { result } = current;
  const flow = restore(found.input);
  const canPolish = configuredModel("summary") !== undefined;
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
          {saved.has(CONTACT) && (
            <p>
              The customer asks to hear from an expert:{" "}
              <a href={mailto(saved.get(CONTACT)!.answer)}>{saved.get(CONTACT)!.answer}</a>
            </p>
          )}
          {saved.has(CHANGED) && (
            <p>
              Updated {time.format(saved.get(CHANGED)!.updatedAt)} UTC · changed:{" "}
              {saved.get(CHANGED)!.answer}
            </p>
          )}
          <section className="card">
            <h2>Why it was sent</h2>
            <ul>
              {found.reasons.map((reason) => (
                <li key={reason}>{expertReason(reason)}</li>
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
              <DescribeForm id={id} />
            )}
          </section>
          <Reasoning result={result} />
          <form action={saveAnswers} className="card" id="reference">
            <UnsavedGuard form="reference" />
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
                  <NoteField
                    key={saved.get(part)?.answer ?? ""}
                    name={part}
                    label={REFERENCE_LABELS[part]!}
                    defaultValue={saved.get(part)?.answer ?? ""}
                    canPolish={part !== "articles" && canPolish}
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
            <SavedNote />
          </form>
          <form action={markAnswered} className="card">
            <input type="hidden" name="case" value={id} />
            <input type="hidden" name="done" value={saved.has(ANSWERED) ? "" : "yes"} />
            <p className="muted">
              {saved.has(ANSWERED)
                ? "Marked as answered."
                : "This case stays in Waiting until you mark it as answered. Save your text first."}
            </p>
            <button type="submit" className="secondary">
              {saved.has(ANSWERED) ? "Move back to waiting" : "Mark as answered"}
            </button>
          </form>
        </article>
      </div>
    </div>
  );
}
