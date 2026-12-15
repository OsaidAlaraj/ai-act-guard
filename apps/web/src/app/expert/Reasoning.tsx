import { LEGAL_TEST_STEPS, type FullAssessmentResult, type FullObligation } from "@aag/engine";
import { factById, provision, ruleTitle, STEP_NAMES } from "../../lib/flow";
import { own, shared } from "../../lib/shared";

const VERDICTS = {
  applies: "Applies",
  "does-not-apply": "Doesn’t apply",
  "cannot-tell": "Can’t tell yet",
} as const;

const question = (id: string) => factById(id)?.question ?? id;

/** One rule: the title and verdict on one line, the reasoning and sources behind a click. */
function Rule({
  o,
  tail,
  commonMissing,
  commonCites,
}: {
  o: FullObligation;
  tail: readonly string[];
  commonMissing: readonly string[];
  commonCites: readonly string[];
}) {
  const reason = o.verdict === "cannot-tell" ? own(o.reason, tail) : o.reason;
  const missing = o.missingFacts.filter((id) => !commonMissing.includes(id));
  return (
    <li>
      <details>
        <summary>
          <span>{ruleTitle(o.ruleId)}</span>
          <span className="verdict" data-verdict={o.verdict}>
            {VERDICTS[o.verdict]}
          </span>
        </summary>
        <p>{reason}</p>
        {missing.length > 0 && (
          <ul className="need">
            {missing.map((id) => (
              <li key={id}>{question(id)}</li>
            ))}
          </ul>
        )}
        {o.citations.some((id) => !commonCites.includes(id)) && (
          <p className="sources">
            {o.citations.filter((id) => !commonCites.includes(id)).map(cite)}
          </p>
        )}
      </details>
    </li>
  );
}

const cite = (id: string, i: number) => {
  const source = provision(id);
  return (
    <span key={id}>
      {i > 0 && "; "}
      {source?.sourceUrl ? (
        <a href={source.sourceUrl} target="_blank" rel="noreferrer">
          {source.title}
        </a>
      ) : (
        (source?.title ?? id)
      )}{" "}
      ({source?.binding ? "binding" : "guidance"})
    </span>
  );
};

/** Sources every rule in a group cites: said once, above the group. */
const commonCitations = (group: readonly FullObligation[]) =>
  group.length < 2
    ? []
    : group[0]!.citations.filter((id) => group.every((o) => o.citations.includes(id)));

/** The result as an expert reads it: the position first, then what needs judgment, then the detail. */
export function Reasoning({ result }: { result: FullAssessmentResult }) {
  const rules = (verdict: FullObligation["verdict"]) =>
    result.obligations.filter((o) => o.verdict === verdict);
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
      <section className="card">
        <h2>The position</h2>
        <p className="tally">
          <strong>{applying.length}</strong> apply · <strong>{open.length}</strong> need judgment ·{" "}
          <strong>{out.length}</strong> don’t apply
        </p>
      </section>

      {open.length > 0 && (
        <section className="card">
          <h2>Needs your judgment</h2>
          {(common.tail.length > 0 || common.missing.length > 0 || commonCites.length > 0) && (
            <div className="common">
              {common.tail.length > 0 && (
                <p>
                  <strong>Same for all {open.length}:</strong> {common.tail.join(" ")}
                </p>
              )}
              {commonCites.length > 0 && (
                <p className="sources">
                  <strong>Sources for all {open.length}:</strong> {commonCites.map(cite)}
                </p>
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
          <ul className="rules">
            {open.map((o) => (
              <Rule
                key={o.ruleId}
                o={o}
                tail={common.tail}
                commonMissing={common.missing}
                commonCites={commonCites}
              />
            ))}
          </ul>
        </section>
      )}

      {applying.length > 0 && (
        <section className="card">
          <h2>Rules that apply</h2>
          <ul className="rules">
            {applying.map((o) => (
              <Rule key={o.ruleId} o={o} tail={[]} commonMissing={[]} commonCites={[]} />
            ))}
          </ul>
        </section>
      )}

      {out.length > 0 && (
        <section className="card">
          <details>
            <summary className="plain">
              <h2>Rules that don’t apply ({out.length})</h2>
            </summary>
            <p className="muted">{out.map((o) => ruleTitle(o.ruleId)).join(" · ")}</p>
          </details>
        </section>
      )}

      <section className="card">
        <details>
          <summary className="plain">
            <h2>What the customer told us</h2>
          </summary>
          {answered.map(({ step, facts }) => (
            <div key={step}>
              <h3>{STEP_NAMES[step]}</h3>
              <dl className="facts">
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
      </section>
    </>
  );
}
