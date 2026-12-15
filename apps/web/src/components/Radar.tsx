import type { FullObligation, LegalTestStep } from "@aag/engine";

/** Which corner of the chart a rule belongs to. A new legal-test step must be placed here. */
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
    return { name, total: rules.length, applies: count("applies"), open: count("cannot-tell") };
  });
}

const point = (i: number, n: number, r: number) => {
  const a = (i / n) * 2 * Math.PI - Math.PI / 2;
  return [r * Math.cos(a), r * Math.sin(a)] as const;
};
const ring = (radii: readonly number[]) =>
  radii
    .map((r, i) =>
      point(i, radii.length, r)
        .map((v) => v.toFixed(1))
        .join(","),
    )
    .join(" ");

/**
 * How many of each area's rules apply or are still open: a picture of counts, never a score.
 * The same numbers are listed beside it for screen readers.
 */
export function Radar({ obligations }: { obligations: readonly FullObligation[] }) {
  const data = areas(obligations).filter((a) => a.total > 0);
  const n = data.length;
  // Square root keeps one rule of ten visible; the centre means none.
  const reach = (count: number, total: number) => 100 * Math.sqrt(count / total);
  const solid = data.map((a) => reach(a.applies, a.total));
  const dashed = data.map((a) => reach(a.applies + a.open, a.total));
  return (
    <div className="radar">
      <svg viewBox="-190 -135 380 265" aria-hidden="true">
        {[0.25, 0.5, 0.75, 1]
          .map((f) => 100 * Math.sqrt(f))
          .map((r) => (
            <polygon key={r} className="web" points={ring(data.map(() => r))} />
          ))}
        {data.map((a, i) => {
          const [x, y] = point(i, n, 100);
          return <line key={a.name} className="web" x1="0" y1="0" x2={x} y2={y} />;
        })}
        <g className="grow">
          <polygon className="open" points={ring(dashed)} />
          <polygon className="applies" points={ring(solid)} />
          {solid.map((r, i) => {
            const [x, y] = point(i, n, r);
            return r > 0 && <circle key={data[i]!.name} cx={x} cy={y} r="3.5" />;
          })}
        </g>
        {data.map((a, i) => {
          const [x, y] = point(i, n, 116);
          const anchor = x > 20 ? "start" : x < -20 ? "end" : "middle";
          return (
            <text key={a.name} x={x} y={y + 4} textAnchor={anchor}>
              {a.name}
            </text>
          );
        })}
      </svg>
      <p className="legend" aria-hidden="true">
        <i className="applies" /> Applies <i className="open" /> Still open
      </p>
      <ul>
        {data.map((a) => (
          <li key={a.name} data-quiet={a.applies + a.open === 0 || undefined}>
            <strong>{a.name}</strong>
            <span>
              {a.applies} of {a.total} apply{a.open > 0 && `, ${a.open} open`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
