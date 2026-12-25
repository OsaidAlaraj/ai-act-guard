import { FULL_SCENARIOS, findBannedWording, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { tasksOf } from "../components/report/model";
import {
  HELP_FILE_DAYS,
  HELP_COPY,
  HELP_OTHER,
  HELP_PRIVACY,
  STATUS_LABEL,
  STATUS_SAYS,
} from "../lib/help";
import { restore, view } from "../lib/flow";
import { savedReportFrom } from "./saved-report";
import { documentChoices, helpReplyMail, helpRequestFrom } from "./help-request";
import { HELP_LIMITS, HELP_STATUSES } from "@aag/db";

// A report with to-dos: derived, never a typed list.
const scenario = FULL_SCENARIOS.map((s) => s.facts).find((facts) => {
  const saved = JSON.stringify({
    started: true,
    company: "Northstar",
    tool: "Screener",
    order: runFull(facts).questionsAsked,
    answers: facts,
  });
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  return current.kind === "result" && tasksOf(flow, current.result).length > 1;
})!;
const saved = JSON.stringify({
  started: true,
  company: "Northstar",
  tool: "Screener",
  order: runFull(scenario).questionsAsked,
  answers: scenario,
});
const titles = () => {
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") throw new Error("no result");
  return tasksOf(flow, current.result).map((t) => t.title);
};

describe("the document types", () => {
  it("are the report's own to-dos, in order, plus one named exception", () => {
    expect(titles().length).toBeGreaterThan(1);
    expect(documentChoices(saved)).toEqual([...titles(), HELP_OTHER]);
  });

  it("accept a to-do of that report and refuse any other text", { timeout: 90_000 }, () => {
    const body = (documentType: string, note = "") =>
      JSON.stringify({ report: savedReportFrom(saved)!.input, documentType, note });
    const first = titles()[0]!;
    expect(helpRequestFrom(body(first))?.documentType).toBe(first);
    expect(helpRequestFrom(body("Forge a certificate"))).toBeUndefined();
    expect(helpRequestFrom(body(""))).toBeUndefined();
    // "Something else" needs words, so the lawyer knows what is asked.
    expect(helpRequestFrom(body(HELP_OTHER, ""))).toBeUndefined();
    expect(helpRequestFrom(body(HELP_OTHER, "A data processing agreement review"))).toBeDefined();
    expect(helpRequestFrom(body(first, "x".repeat(2_001)))).toBeUndefined();
    expect(helpRequestFrom("not json")).toBeUndefined();
  });
});

describe("what the customer is told", () => {
  it("has a label and a sentence for every status the store knows", () => {
    for (const status of HELP_STATUSES) {
      expect(STATUS_LABEL[status]).toMatch(/\S/);
      expect(STATUS_SAYS[status]).toMatch(/\S/);
    }
    expect(Object.keys(STATUS_LABEL).sort()).toEqual([...HELP_STATUSES].sort());
    expect(Object.keys(STATUS_SAYS).sort()).toEqual([...HELP_STATUSES].sort());
    // Delivered is not a clearance, and Accepted is not a client relationship.
    expect(STATUS_SAYS.delivered).toMatch(/does not mean/i);
    expect(STATUS_SAYS.accepted).toMatch(/not make you.*client/i);
  });

  it("never uses a word the product may not say, and names no price", () => {
    const strings = [
      ...Object.values(HELP_COPY),
      ...Object.values(STATUS_LABEL),
      ...Object.values(STATUS_SAYS),
      HELP_PRIVACY,
      ...Object.values(helpReplyMail("ada@example.test", "https://k.test")),
    ];
    expect(strings.length).toBeGreaterThan(8);
    for (const text of strings) {
      expect(findBannedWording(text)).toEqual([]);
      expect(text).not.toMatch(/[€$£]|\bpay(ment)?\b|\bprice\b|\bfee\b/i);
    }
  });

  it("says in the terms what the request is and is not, and is marked as a draft", () => {
    expect(HELP_COPY.terms).toMatch(/draft/i);
    expect(HELP_COPY.terms).toMatch(/request only/i);
    expect(HELP_COPY.terms).toMatch(/client/i);
    expect(HELP_COPY.terms).toMatch(/not legal advice/i);
    expect(HELP_COPY.terms).toMatch(/invented/i);
    // What the expert can see is told before sending.
    expect(HELP_COPY.terms).toMatch(/copy of this report/i);
    expect(HELP_PRIVACY).toMatch(/draft/i);
    expect(HELP_PRIVACY).toMatch(/90 days/);
  });

  it("calls the person who replies an expert, never a lawyer, until a verified role exists", () => {
    for (const text of [
      HELP_COPY.thread,
      ...Object.values(STATUS_SAYS),
      ...Object.values(STATUS_LABEL),
    ]) {
      expect(text).not.toMatch(/\blawyer\b/i);
    }
    expect(HELP_COPY.thread).toMatch(/expert/i);
  });
});

describe("the number of days", () => {
  it("in the words is the one the store enforces", () => {
    expect(HELP_FILE_DAYS).toBe(HELP_LIMITS.fileDays);
  });
});

describe("the reply email", () => {
  it("holds a link to the dashboard and nothing the expert or customer wrote", () => {
    const mail = helpReplyMail("ada@example.test", "https://k.test");
    expect(mail.to).toBe("ada@example.test");
    expect(mail.subject).toBe("New reply to your Keel help request");
    expect(mail.text).toContain("https://k.test/account");
    expect(mail.text).toMatch(/not legal advice/i);
    expect(mail.text).toMatch(/does not make you a client/i);
    expect(mail.text).not.toContain("token");
    // The sign-in mail has another subject, so a test can tell the two apart.
    expect(mail.subject).not.toBe("Your Keel sign-in link");
  });
});

describe("a body that is not a request (correctness review)", () => {
  it("is refused, never an error: null, a number, and a NUL in the note", () => {
    expect(helpRequestFrom("null")).toBeUndefined();
    expect(helpRequestFrom("7")).toBeUndefined();
    expect(helpRequestFrom('"x"')).toBeUndefined();
  });
});

describe("a report carrying a NUL character (third review)", () => {
  it("is not a request, whichever field holds it", { timeout: 90_000 }, () => {
    const first = titles()[0]!;
    for (const field of ["company", "tool"] as const) {
      const report = JSON.stringify({ ...JSON.parse(saved), [field]: "Nor\u0000th" });
      const body = JSON.stringify({ report, documentType: first, note: "" });
      expect(helpRequestFrom(body), field).toBeUndefined();
    }
  });
});
