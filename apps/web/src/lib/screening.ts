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
}

export const GROUPS: readonly Group[] = [
  {
    factId: "p5Manipulation",
    title: "Influencing people",
    rows: [
      ["manipulation", "Pushes people into harmful choices with hidden or deceptive tricks"],
      [
        "vulnerability",
        "Takes advantage of someone’s age, disability or money troubles to harm them",
      ],
    ],
    several: "both",
  },
  {
    factId: "p5Scoring",
    title: "Scoring people",
    rows: [
      ["social", "Scores people’s behaviour and treats them worse in unrelated or unfair ways"],
      ["crime", "Predicts who will commit a crime from their profile or personality"],
    ],
    several: "both",
  },
  {
    factId: "p5Biometric",
    title: "Faces, voices and bodies",
    rows: [
      ["scraping", "Collects faces from the internet or CCTV into a database"],
      ["sensitive", "Guesses race, politics, union membership, beliefs or sexual life from them"],
      ["remote-id", "Identifies people at a distance, live, for the police"],
    ],
    several: "several",
  },
  {
    factId: "p5Emotion",
    title: "Feelings at work or school",
    rows: [
      ["yes", "Reads the emotions of staff, job applicants or students from face or voice"],
      ["medical-safety", "Does that only for medical or safety reasons"],
    ],
    several: "yes",
  },
  {
    factId: "p5Sexual",
    title: "Intimate images",
    rows: [
      ["intimate", "Can make or change sexual images of real people without their consent"],
      ["children", "Can make or change sexual images of children"],
    ],
    several: "both",
  },
];

/** What is ticked on the screen: rows as "factId.value", and whole groups marked "not sure". */
export interface Ticks {
  readonly rows: readonly string[];
  readonly unsure: readonly string[];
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

export function toTicks(answers: Answers): Ticks {
  const rows = GROUPS.flatMap((g) => {
    const value = answers[g.factId];
    const values = value === g.several && g.several !== "yes" ? g.rows.map(([v]) => v) : [value];
    return values.filter((v) => g.rows.some(([row]) => row === v)).map((v) => `${g.factId}.${v}`);
  });
  return { rows, unsure: GROUPS.map((g) => g.factId).filter((id) => answers[id] === "unknown") };
}
