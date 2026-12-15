// The banned-use questions share one screen: "does your tool do any of these?". Each row stands
// for one answer of one engine question; screening.test.ts fails if an answer has no row.
import { FULL_FACTS, type Answers } from "@aag/engine";

export const SCREENING_FACTS = FULL_FACTS.filter((f) => f.step === "prohibited");
export const SCREENING = "screening";

/** The screen a question is shown on. */
export const screenOf = (factId: string) =>
  SCREENING_FACTS.some((f) => f.id === factId) ? SCREENING : factId;

interface Group {
  readonly factId: string;
  readonly title: string;
  readonly rows: readonly (readonly [value: string, label: string])[];
  /** The answer when more than one row of the group is ticked. */
  readonly several?: string;
  /** The rows are alternatives. */
  readonly either?: boolean;
}

export const GROUPS: readonly Group[] = [
  {
    factId: "p5Manipulation",
    title: "Influencing people",
    rows: [
      [
        "manipulation",
        "Uses hidden, manipulative or deceptive tricks that push people into choices that harm, or are likely to harm, them or others",
      ],
      [
        "vulnerability",
        "Takes advantage of someone’s age, disability, or social or economic situation, in a way that harms, or is likely to harm, them or others",
      ],
    ],
    several: "both",
  },
  {
    factId: "p5Scoring",
    title: "Scoring people",
    rows: [
      [
        "social",
        "Scores people over time on their behaviour or personal traits, leading to unrelated or unjustified worse treatment",
      ],
      ["crime", "Predicts who will commit a crime from their profile or personality"],
    ],
    several: "both",
  },
  {
    factId: "p5Biometric",
    title: "Faces, voices and bodies",
    rows: [
      ["scraping", "Collects faces from the internet or CCTV into a database"],
      [
        "sensitive",
        "Guesses race, politics, union membership, beliefs, sex life or sexual orientation from them",
      ],
      [
        "remote-id",
        "Identifies people live and at a distance in public places, for law enforcement",
      ],
    ],
    several: "several",
  },
  {
    factId: "p5Emotion",
    title: "Feelings at work or school",
    rows: [
      [
        "yes",
        "Reads the emotions of staff, job applicants or students from face, voice or other biometric data, for reasons other than medical or safety",
      ],
      ["medical-safety", "Reads those emotions only for medical or safety reasons"],
    ],
    several: "yes",
    // "Other than medical" and "only medical" cannot both be true: ticking one unticks the other.
    either: true,
  },
  {
    factId: "p5Sexual",
    title: "Intimate images",
    rows: [
      [
        "intimate",
        "Can make or change sexual or intimate images, video or audio of real people without their consent",
      ],
      ["children", "Can make or change sexual or intimate images, video or audio of children"],
    ],
    several: "both",
  },
];

/** What is ticked on the screen: rows as "factId.value", and whole groups marked "not sure". */
export interface Ticks {
  readonly rows: readonly string[];
  readonly unsure: readonly string[];
}

/** The rows after one is ticked or unticked. */
export function tickRow(rows: readonly string[], key: string): string[] {
  if (rows.includes(key)) return rows.filter((r) => r !== key);
  const group = GROUPS.find((g) => key.startsWith(`${g.factId}.`));
  const others = group?.either ? rows.filter((r) => !r.startsWith(`${group.factId}.`)) : rows;
  return [...others, key];
}

export function toAnswers({ rows, unsure }: Ticks): Answers {
  return Object.fromEntries(
    GROUPS.map((g) => {
      const ticked = g.rows.filter(([value]) => rows.includes(`${g.factId}.${value}`));
      // A ticked row is a known fact, so it outweighs "not sure".
      if (ticked.length > 1) return [g.factId, g.several!];
      if (ticked[0]) return [g.factId, ticked[0][0]];
      return [g.factId, unsure.includes(g.factId) ? "unknown" : "no"];
    }),
  );
}

/** `kept` holds the rows really ticked: two of three rows cannot be told from the answer. */
export function toTicks(answers: Answers, kept: readonly string[] = []): Ticks {
  const rows = GROUPS.flatMap((g) => {
    const value = answers[g.factId];
    const combined = value === g.several && g.several !== "yes";
    const own = g.rows.map(([v]) => v).filter((v) => kept.includes(`${g.factId}.${v}`));
    const values = !combined ? [value] : own.length > 1 ? own : g.rows.map(([v]) => v);
    return values.filter((v) => g.rows.some(([row]) => row === v)).map((v) => `${g.factId}.${v}`);
  });
  return { rows, unsure: GROUPS.map((g) => g.factId).filter((id) => answers[id] === "unknown") };
}
