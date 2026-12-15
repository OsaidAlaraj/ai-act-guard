import { describe, expect, it } from "vitest";
import { GROUPS, SCREENING_FACTS, tickRow, toAnswers, toTicks } from "./screening";

describe("the banned-use screen", () => {
  it("has a group for every banned-use question the engine asks, and no other", () => {
    expect(GROUPS.map((g) => g.factId)).toEqual(SCREENING_FACTS.map((f) => f.id));
  });

  it("offers every answer: a row, the combination, no or not sure", () => {
    for (const fact of SCREENING_FACTS) {
      const group = GROUPS.find((g) => g.factId === fact.id)!;
      const offered = [...group.rows.map(([v]) => v), group.several, "no", "unknown"];
      for (const option of fact.options) expect(offered).toContain(option.value);
      for (const value of offered) expect(fact.options.map((o) => o.value)).toContain(value);
    }
  });

  it("turns nothing ticked into no, one row into its answer, two into the combination", () => {
    expect(toAnswers({ rows: [], unsure: [] })).toEqual(
      Object.fromEntries(GROUPS.map((g) => [g.factId, "no"])),
    );
    const two = toAnswers({
      rows: ["p5Scoring.social", "p5Scoring.crime", "p5Emotion.medical-safety"],
      unsure: ["p5Sexual"],
    });
    expect(two).toMatchObject({
      p5Scoring: "both",
      p5Emotion: "medical-safety",
      p5Sexual: "unknown",
      p5Manipulation: "no",
    });
  });

  it("shows saved answers as the same ticks", () => {
    const answers = toAnswers({ rows: ["p5Biometric.sensitive"], unsure: ["p5Scoring"] });
    expect(toAnswers(toTicks(answers))).toEqual(answers);
  });

  it("never ticks both emotion rows, and lets other groups tick several", () => {
    const one = tickRow([], "p5Emotion.yes");
    expect(tickRow(one, "p5Emotion.medical-safety")).toEqual(["p5Emotion.medical-safety"]);
    expect(tickRow(["p5Scoring.social"], "p5Scoring.crime")).toHaveLength(2);
    expect(tickRow(["p5Scoring.social"], "p5Scoring.social")).toEqual([]);
  });

  it("ticks only the rows really chosen when two of three share one answer", () => {
    const rows = ["p5Biometric.scraping", "p5Biometric.sensitive"];
    const answers = toAnswers({ rows, unsure: [] });
    expect(toTicks(answers, rows).rows).toEqual(rows);
    expect(toTicks(answers).rows).toHaveLength(3);
  });
});
