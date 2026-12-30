import type { CSSProperties } from "react";
// The ring: 47 lines, one per rule, in the shape of the logo. A line that lights up is a rule that applies.
// The logo's two cuts split the ring into a quarter and the rest: rules 1 to 12 sit in the quarter, the other 35 follow.

export const COUNT = 47,
  QUARTER = 12;
/** Degrees clockwise from the top. */
export const angleOf = (i: number) =>
  i < QUARTER ? 6 + (i * 78) / (QUARTER - 1) : 96 + ((i - QUARTER) * 258) / (COUNT - QUARTER - 1);

export const Logo = ({ className: c = "" }: { className?: string }) => (
  <svg className={`logo ${c}`} viewBox="2 2 44 44" aria-hidden="true">
    {[arc(42.91, 25.8, 22.2, 5.09, true), arc(25.8, 5.09, 42.91, 22.2)].map((d, i) => (
      <path
        key={i}
        className={i ? "logo-lit" : undefined}
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="5.6"
      />
    ))}
  </svg>
);
function arc(x1: number, y1: number, x2: number, y2: number, big = false) {
  return `M${x1} ${y1}A19 19 0 ${big ? 1 : 0} 1 ${x2} ${y2}`;
}

/** The logo, large and see-through, with no edges. */
export const BigLogo = () => (
  <svg className="logo-big" viewBox="2 2 44 44" aria-hidden="true">
    <g fill="none" strokeWidth="4">
      <path d={arc(42.91, 25.8, 22.2, 5.09, true)} stroke="rgb(255 255 255 / .24)" pathLength={1} />
      <path d={arc(25.8, 5.09, 42.91, 22.2)} stroke="#ff872b" pathLength={1} />
    </g>
  </svg>
);

export interface RingProps {
  marks: string;
  on?: number | undefined;
  onHover?: ((i: number | undefined) => void) | undefined;
  onPick?: ((i: number) => void) | undefined;
  fresh?: boolean;
  scan?: boolean;
  className?: string;
}
/** `marks` holds one letter per rule: a applies, u can't tell yet, d doesn't apply. Always shown beside words that say the same. */
export function Ring({ marks, on, onHover, onPick, fresh, scan, className: c = "" }: RingProps) {
  const live = onHover || onPick;
  return (
    <svg
      className={`ring${fresh ? " ring-fresh" : ""}${scan ? " ring-scan" : ""}${on === undefined ? "" : " ring-held"} ${c}`}
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      onPointerLeave={onHover && (() => onHover(undefined))}
    >
      {[...marks].map((m, i) => (
        <g
          key={i}
          transform={`rotate(${angleOf(i).toFixed(2)})`}
          style={{ "--i": i } as CSSProperties}
          className={`line line-${m}${on === i ? " line-on" : ""}`}
          onPointerEnter={onHover && (() => onHover(i))}
          onClick={onPick && (() => onPick(i))}
        >
          {live && <rect className="line-hit" x="-5.200" y="-100" width="10.400" height="42" />}
          <rect className="line-ink" />
        </g>
      ))}
    </svg>
  );
}

/** A ring with something to read in its middle. */
export const Dial = ({
  children,
  className: c = "",
  ...ring
}: RingProps & { children?: import("react").ReactNode }) => (
  <div className={`dial ${c}`}>
    <Ring {...ring} />
    {children && <div className="dial-in">{children}</div>}
  </div>
);
