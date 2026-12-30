import { caseStore } from "@aag/db";
import { notFound, redirect } from "next/navigation";
import { restore, view } from "../../../../lib/flow";
import { configuredModel } from "../../../../server/model";
import { currentExpert, database } from "../../../../server/expert";
import { markAnswered, saveAnswers } from "../../actions";
import { ANSWERED, CHANGED, CONTACT } from "../../case-state";
import { Top } from "../../desk-parts";
import { DescribeForm } from "../../DescribeForm";
import { expertReason, REVIEW_LABELS, ROLE_LABELS } from "../../labels";
import { NoteField } from "../../NoteField";
import { REFERENCE_LABELS, REFERENCE_PARTS } from "../../parts";
import { day, Queue } from "../../Queue";
import { Reasoning } from "../../Reasoning";
import { SavedNote, UnsavedGuard } from "../../Unsaved";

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
    <>
      <Top
        title={`${found.tool} · ${found.company}`}
        lead={
          <>
            Role: <span style={{ textTransform: "capitalize" }}>{found.role}</span>. Sent{" "}
            {day.format(found.createdAt)}. Legal content version {result.legalContentVersion}.
            {flow.link && ` Page given: ${flow.link}`}
          </>
        }
      />
      {saved.has(CONTACT) && (
        <p className="case-alert">
          <b>The customer asks to hear from an expert:</b>{" "}
          <a href={mailto(saved.get(CONTACT)!.answer)}>{saved.get(CONTACT)!.answer}</a>
        </p>
      )}
      {saved.has(CHANGED) && (
        <p className="case-alert">
          <b>Updated {time.format(saved.get(CHANGED)!.updatedAt)} UTC · changed: </b>
          {saved.get(CHANGED)!.answer}
        </p>
      )}
      <div className="cgrid">
        <Queue open={id} />
        <div className="case-main">
          <section aria-labelledby="why">
            <h2 id="why">Why it was sent</h2>
            <ul className="reasons2">
              {found.reasons.map((reason) => (
                <li key={reason}>{expertReason(reason)}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="desc">
            <h2 id="desc">Description</h2>
            {found.description ? (
              <>
                <p>{found.description}</p>
                <p className="hint">AI-written, check it.</p>
              </>
            ) : (
              <DescribeForm id={id} />
            )}
          </section>
          <Reasoning result={result} />
        </div>
        <aside className="refform" aria-labelledby="your-answer">
          <h2 id="your-answer">Your reference answer</h2>
          <p className="hint">
            What a careful expert would say. Fill in only what you are sure of.
          </p>
          <form action={saveAnswers} className="stack" id="reference">
            <UnsavedGuard form="reference" />
            <input type="hidden" name="case" value={id} />
            {REFERENCE_PARTS.map((part) => {
              const fieldId = `part-${part}`;
              return (
                <div key={part} className="field">
                  <label htmlFor={fieldId}>{REFERENCE_LABELS[part]}</label>
                  {PICKS[part] ? (
                    // Keyed on the saved value: a select keeps its first default otherwise.
                    <select
                      key={saved.get(part)?.answer ?? ""}
                      id={fieldId}
                      name={part}
                      defaultValue={saved.get(part)?.answer ?? ""}
                    >
                      <option value="">Not given</option>
                      {Object.entries(choices(part, saved.get(part)?.answer)).map(
                        ([value, text]) => (
                          <option key={value} value={value}>
                            {text}
                          </option>
                        ),
                      )}
                    </select>
                  ) : (
                    <NoteField
                      key={saved.get(part)?.answer ?? ""}
                      id={fieldId}
                      name={part}
                      defaultValue={saved.get(part)?.answer ?? ""}
                      canPolish={part !== "articles" && canPolish}
                    />
                  )}
                  {saved.get(part) && (
                    <span className="hint">
                      Saved by {saved.get(part)!.author}, {day.format(saved.get(part)!.updatedAt)}
                    </span>
                  )}
                </div>
              );
            })}
            <div className="acts">
              <button type="submit" className="btn btn-line">
                Save
              </button>
              <SavedNote />
            </div>
          </form>
          <form action={markAnswered} className="stack">
            <input type="hidden" name="case" value={id} />
            <input type="hidden" name="done" value={saved.has(ANSWERED) ? "" : "yes"} />
            {/* What the button does, truthfully: there is no send to the company yet, so nothing
                here says the company will see anything. Taking it back is the same form. */}
            <button
              type="submit"
              className={`btn ${saved.has(ANSWERED) ? "btn-line" : "btn-main"}`}
            >
              {saved.has(ANSWERED) ? "Move back to waiting" : "Mark as answered"}
            </button>
            <p className="hint">
              {saved.has(ANSWERED)
                ? "Marked as answered. You can move it back to waiting at any time."
                : `Nothing is sent to ${found.company}. The case leaves Waiting here, and you can move it back at any time. Save your text first.`}
            </p>
          </form>
        </aside>
      </div>
    </>
  );
}
