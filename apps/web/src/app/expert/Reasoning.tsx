import { LEGAL_TEST_STEPS, type FullAssessmentResult, type FullObligation } from "@aag/engine";
import { factById, ruleTitle, STEP_NAMES } from "../../lib/flow";
import { own, shared } from "../../lib/shared";
import { Sources } from "../../components/Sources";
import { Counts, Says } from "../../brightline/ui";
import { countedRules } from "../../components/report/model";

/** The engine's sentence when it only knows that something is unanswered. */
const GENERIC = "We can’t tell yet: we need to know more";

const question = (id: string) => factById(id)?.question ?? id;

/** One rule: the title and verdict on one line, the reasoning and sources behind a click. */
function Rule({
  o,
  tail,
  commonCites,
}: {
  o: FullObligation;
  tail: readonly string[];
  commonCites: readonly string[];
}) {
  const reason = o.verdict === "cannot-tell" ? own(o.reason, tail) : o.reason;
  // An open rule names every question it waits for, shared ones included.
  const missing = o.missingFacts;
  return (
    <li>
      <details>
        <summary>
          <Says verdict={o.verdict} /> {ruleTitle(o.ruleId)}
        </summary>
        {!(missing.length > 0 && reason.startsWith(GENERIC)) && <p>{reason}</p>}
        {missing.length > 0 && (
          <>
            <p>
              <strong>To decide this we still need an answer to:</strong>
            </p>
            <ul className="need">
              {missing.map((id) => (
                <li key={id}>{question(id)}</li>
              ))}
            </ul>
          </>
        )}
        {o.citations.some((id) => !commonCites.includes(id)) && (
          <Sources ids={o.citations.filter((id) => !commonCites.includes(id))} />
        )}
      </details>
    </li>
  );
}

const BANNED = "Possible banned practice: ";

/** The rules that drop out, as lists; the banned practices share one heading, not a prefix each. */
function Dropped({ titles }: { titles: readonly string[] }) {
  const banned = titles.filter((t) => t.startsWith(BANNED)).map((t) => t.slice(BANNED.length));
  const groups: readonly [string, readonly string[]][] = [
    ["Banned practices", banned.map((t) => t.charAt(0).toUpperCase() + t.slice(1))],
    ["Other rules", titles.filter((t) => !t.startsWith(BANNED))],
  ];
  return (
    <div className="dropped">
      {groups.map(
        ([heading, list]) =>
          list.length > 0 && (
            <div key={heading}>
              <h3>
                {heading} ({list.length})
              </h3>
              <ul>
                {list.map((title) => (
                  <li key={title}>{title}</li>
                ))}
              </ul>
            </div>
          ),
      )}
    </div>
  );
}

/** Sources every rule in a group cites: said once, above the group. */
const commonCitations = (group: readonly FullObligation[]) =>
  group.length < 2
    ? []
    : group[0]!.citations.filter((id) => group.every((o) => o.citations.includes(id)));

/** The result as an expert reads it: the position first, then what needs judgment, then the detail. */
export function Reasoning({ result }: { result: FullAssessmentResult }) {
  const counted = countedRules(result);
  const rules = (verdict: FullObligation["verdict"]) =>
    counted.filter((o) => o.verdict === verdict);
  const open = rules("cannot-tell");
  const applying = rules("applies");
  const out = rules("does-not-apply");
  const common = shared(open);
  const commonCites = commonCitations(open);
  const answered = LEGAL_TEST_STEPS.map((step) => ({
    step,
    facts: result.memo.facts.filter((f) => f.step === step),
  })).filter((s) => s.facts.length > 0);

  return (
    <>
      <section>
        <Counts
          of={{
            applies: applying.length,
            cannotTell: open.length,
            doesNotApply: out.length,
          }}
        />
      </section>
      <div className="judge">
        {open.length > 0 && (
          <section>
            <h2>
              Needs your judgment <b className="n">{open.length}</b>
            </h2>
            {(common.tail.length > 0 || common.missing.length > 0 || commonCites.length > 0) && (
              <div className="common">
                {common.tail.length > 0 && (
                  <p>
                    <strong>Same for all {open.length}:</strong> {common.tail.join(" ")}
                  </p>
                )}
                {commonCites.length > 0 && (
                  <Sources ids={commonCites} label={`Sources for all ${open.length}`} />
                )}
                {common.missing.length > 0 && (
                  <>
                    <p>
                      <strong>Facts missing for all {open.length}:</strong>
                    </p>
                    <ul className="need">
                      {common.missing.map((id) => (
                        <li key={id}>{question(id)}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
            <ul>
              {open.map((o) => (
                <Rule key={o.ruleId} o={o} tail={common.tail} commonCites={commonCites} />
              ))}
            </ul>
          </section>
        )}
        {applying.length > 0 && (
          <section>
            <h2>
              Applies <b className="n">{applying.length}</b>
            </h2>
            <ul>
              {applying.map((o) => (
                <Rule key={o.ruleId} o={o} tail={[]} commonCites={[]} />
              ))}
            </ul>
          </section>
        )}
        {out.length > 0 && (
          <details>
            <summary>
              {out.length} {out.length === 1 ? "rule doesn’t" : "rules don’t"} apply
            </summary>
            <Dropped titles={out.map((o) => ruleTitle(o.ruleId))} />
          </details>
        )}
      </div>
      <details className="told-all">
        <summary>What the customer told us</summary>
        {answered.map(({ step, facts }) => (
          <div key={step}>
            <h3>{STEP_NAMES[step]}</h3>
            <dl className="facts2 told">
              {facts.map((f) => (
                <div key={f.factId}>
                  <dt>{f.question}</dt>
                  <dd>{f.answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </details>
    </>
  );
}
