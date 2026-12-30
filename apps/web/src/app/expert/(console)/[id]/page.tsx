import { caseStore } from "@aag/db";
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
import { day } from "../../format";
import { Steps } from "../../DeskRow";
import { stepOf } from "../../case-standing";
import { Top } from "../../../../brightline/shell";
import { Btn } from "../../../../brightline/ui";
import Link from "next/link";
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

  const note = (part: string) => saved.get(part);
  return (
    <>
      <Top
        title={found.tool}
        lead={`${found.company}, sent ${time.format(found.createdAt)} UTC. Role: ${found.role}. Legal content version ${result.legalContentVersion}.${flow.link ? ` Page given: ${flow.link}` : ""}`}
        side={
          <>
            <Steps
              step={stepOf({
                done: saved.has(ANSWERED),
                parts: REFERENCE_PARTS.filter((p) => saved.has(p)).length,
                description: found.description,
              })}
            />
            <Link href="/expert/cases">All cases</Link>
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
          <b>Updated {time.format(saved.get(CHANGED)!.updatedAt)} UTC. Changed:</b>{" "}
          {saved.get(CHANGED)!.answer}
        </p>
      )}
      <div className="case">
        <div>
          <section>
            <h2>Why it was sent</h2>
            <ul className="reasons2">
              {found.reasons.map((reason) => (
                <li key={reason}>{expertReason(reason)}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2>The case in short</h2>
            {found.description ? (
              <>
                <p>{found.description}</p>
                <p className="hint">AI-written. Check it.</p>
              </>
            ) : (
              <>
                <p>No description yet.</p>
                <DescribeForm id={id} />
              </>
            )}
          </section>
          <Reasoning result={result} />
        </div>
        <aside className="refform" aria-labelledby="your-answer">
          <form action={saveAnswers} className="stack" id="reference">
            <UnsavedGuard form="reference" />
            <h2 id="your-answer">Your reference answer</h2>
            <p className="hint">
              What a careful expert would say. Fill in only what you are sure of.
            </p>
            <input type="hidden" name="case" value={id} />
            {REFERENCE_PARTS.map((part) => (
              <div key={part} className="field">
                <label htmlFor={`part-${part}`}>{REFERENCE_LABELS[part]}</label>
                {PICKS[part] ? (
                  // Keyed on the saved value: a select keeps its first default otherwise.
                  <select
                    id={`part-${part}`}
                    key={note(part)?.answer ?? ""}
                    name={part}
                    defaultValue={note(part)?.answer ?? ""}
                  >
                    <option value="">Not given</option>
                    {Object.entries(choices(part, note(part)?.answer)).map(([value, text]) => (
                      <option key={value} value={value}>
                        {text}
                      </option>
                    ))}
                  </select>
                ) : (
                  <NoteField
                    key={note(part)?.answer ?? ""}
                    name={part}
                    label={REFERENCE_LABELS[part]!}
                    defaultValue={note(part)?.answer ?? ""}
                    canPolish={part !== "articles" && canPolish}
                  />
                )}
                {note(part) && (
                  <span className="hint">
                    Saved by {note(part)!.author}, {day.format(note(part)!.updatedAt)}
                  </span>
                )}
              </div>
            ))}
            <div className="acts">
              <Btn type="submit">Save answer</Btn>
              <SavedNote />
            </div>
          </form>
          <form action={markAnswered} className="stack">
            <input type="hidden" name="case" value={id} />
            <input type="hidden" name="done" value={saved.has(ANSWERED) ? "" : "yes"} />
            {/* What the button does, truthfully: there is no send to the company yet, so nothing
                here says the company will see anything. Taking it back is the same form. */}
            <Btn kind={saved.has(ANSWERED) ? "line" : "main"} type="submit">
              {saved.has(ANSWERED) ? "Move back to waiting" : "Mark as answered"}
            </Btn>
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
