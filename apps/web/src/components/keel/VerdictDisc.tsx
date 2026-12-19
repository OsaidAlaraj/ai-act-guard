import type { StepVerdict } from "@aag/engine";
import { VERDICT_WORD } from "./verdict";

/** A different shape per verdict, so colour is never the only signal. */
const GLYPH: Record<StepVerdict, string> = {
  applies: "M5 10.5l3.6 3.6L15.2 6.5",
  "cannot-tell": "M7.3 7.6a2.8 2.8 0 1 1 4 2.5c-.9.5-1.3 1-1.3 1.9 M10 15.2h.01",
  "does-not-apply": "M6 10h8",
};

/** The disc alone, hidden from assistive tech: the word beside it says the same. */
export function VerdictMark({ verdict, size }: { verdict: StepVerdict; size?: "sm" }) {
  return (
    <span
      className={`keel-disc${size === "sm" ? " keel-disc--sm" : ""}`}
      data-verdict={verdict}
      aria-hidden="true"
    >
      <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path
          d={GLYPH[verdict]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/** The verdict as the screens show it: the disc, and always its word. */
export function VerdictDisc({ verdict }: { verdict: StepVerdict }) {
  return (
    <span className="keel-verdict" data-verdict={verdict}>
      <VerdictMark verdict={verdict} />
      {VERDICT_WORD[verdict]}
    </span>
  );
}
