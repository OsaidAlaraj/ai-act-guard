import type { FullObligation, LegalTestStep } from "@aag/engine";

/** Which ring a rule belongs to. A new legal-test step must be placed here. */
const AREA: Record<LegalTestStep, string> = {
  start: "Other duties",
  role: "Other duties",
  prohibited: "Banned uses",
  "high-risk": "High-risk",
  exemption: "High-risk",
  transparency: "Transparency",
  literacy: "AI literacy",
  verdict: "Other duties",
};

export function areas(obligations: readonly FullObligation[]) {
  return [...new Set(Object.values(AREA))].map((name) => {
    const rules = obligations.filter((o) => AREA[o.step] === name);
    const count = (v: FullObligation["verdict"]) => rules.filter((o) => o.verdict === v).length;
    return {
      name,
      total: rules.length,
      applies: count("applies"),
      open: count("cannot-tell"),
      none: count("does-not-apply"),
    };
  });
}

const RADIUS = 42;
const LENGTH = 2 * Math.PI * RADIUS;

/** One ring: dark for rules that apply, orange for open ones, grey for those that do not. */
function Ring({ applies, open, none }: { applies: number; open: number; none: number }) {
  const total = applies + open + none;
  let offset = 0;
  const arc = (count: number, className: string) => {
    if (!count) return null;
    const length = (count / total) * LENGTH;
    const circle = (
      <circle
        key={className}
        className={className}
        cx="50"
        cy="50"
        r={RADIUS}
        strokeDasharray={`${length} ${LENGTH - length}`}
        strokeDashoffset={-offset}
      />
    );
    offset += length;
    return circle;
  };
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle className="track" cx="50" cy="50" r={RADIUS} />
      {arc(applies, "applies")}
      {arc(open, "open")}
      {arc(none, "none")}
    </svg>
  );
}

/**
 * Where the rules fall, one ring per area: how many apply, are still open or do not apply.
 * A picture of counts, never a score; the same numbers are written under each ring.
 */
export function Donuts({ obligations }: { obligations: readonly FullObligation[] }) {
  const data = areas(obligations).filter((a) => a.total > 0);
  return (
    <div className="donuts">
      <ul>
        {data.map((a) => (
          <li key={a.name}>
            <div className="ring">
              <Ring applies={a.applies} open={a.open} none={a.none} />
              <strong>
                {a.total}
                <small>{a.total === 1 ? "rule" : "rules"}</small>
              </strong>
            </div>
            <b>{a.name}</b>
            <span>
              {a.applies} apply · {a.open} open · {a.none} not
            </span>
          </li>
        ))}
      </ul>
      <p className="legend">
        <i className="applies" /> Applies <i className="open" /> Still open <i className="none" />{" "}
        Does not apply
      </p>
    </div>
  );
}
