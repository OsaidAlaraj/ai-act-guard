// Track (T-051): what changed in our legal content since a customer saved a report, in plain words.
// Pure: reads the saved row, runs the engine on the saved answers, names what moved. No React, no fetch.
import {
  LEGAL_CONTENT_VERSION,
  changesSince,
  parseSnapshot,
  nextFullStep,
  type Answers,
  type Lookup,
  type RuleChange,
  type SourceChange,
} from "@aag/engine";
import { VERDICT_WORD } from "../components/keel/verdict";
import { factById, provision, reviewLevelOf, ruleTitle } from "../lib/flow";
import { sourceLabel } from "../lib/source-label";
import type { FullRuleId } from "@aag/engine";

export interface TrackedRow {
  readonly knowledgeVersion: string;
  readonly ruleSnapshot?: string | undefined;
  readonly input: string;
}

export interface RuleLine {
  readonly ruleId: string;
  readonly name: string;
  readonly from?: string;
  readonly to?: string;
  readonly line: string;
}
export interface SourceLine {
  readonly id: string;
  readonly label: string;
  readonly line: string;
  /** Rules that rest on it, the scope row not counted. */
  readonly ruleCount: number;
}

export type Tracking =
  | { readonly status: "same"; readonly line: string }
  | { readonly status: "untracked"; readonly line: string }
  | {
      readonly status: "affected";
      readonly headline: string;
      readonly rules: readonly RuleLine[];
      readonly sources: readonly SourceLine[];
      readonly lawyerLine?: string;
    };

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
const when = (iso: string | undefined): string | undefined =>
  iso && !Number.isNaN(Date.parse(iso)) ? day.format(new Date(iso)) : undefined;

/** The saved answers, when every one is a question and an option the engine still has. */
function answersOf(input: string): Answers | undefined {
  try {
    const raw = (JSON.parse(input) as { answers?: unknown }).answers;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
    const entries = Object.entries(raw as Record<string, unknown>);
    const known = entries.every(
      ([id, value]) =>
        typeof value === "string" && factById(id)?.options.some((o) => o.value === value),
    );
    return known ? (Object.fromEntries(entries) as Answers) : undefined;
  } catch {
    return undefined;
  }
}

const UNTRACKED =
  "Made before changes were tracked, so we cannot compare it. Check again to start tracking.";
const CANNOT_COMPARE =
  "We cannot compare this report with today’s questions. Check again to see where it stands.";

const nameOf = (c: { ruleId: string; name?: string | undefined }) =>
  c.name ?? (ruleTitle(c.ruleId as FullRuleId) as string | undefined) ?? c.ruleId;

function ruleLine(c: RuleChange): RuleLine {
  const name = nameOf(c);
  const base = { ruleId: c.ruleId, name };
  switch (c.kind) {
    case "verdict": {
      const from = VERDICT_WORD[c.from!];
      const to = VERDICT_WORD[c.to!];
      return {
        ...base,
        from,
        to,
        line: `${name}: ${from} → ${to}. Check again for the reason and source.`,
      };
    }
    case "date": {
      const a = when(c.fromDate) ?? "no date";
      const b = when(c.toDate) ?? "no date";
      return { ...base, line: `${name}: applies from ${a}, now from ${b}.` };
    }
    case "cites":
      return {
        ...base,
        line: `${name}: it now rests on different articles. Check again to see which.`,
      };
    case "source":
      return { ...base, line: `${name}: an article it rests on changed, see below.` };
    case "new":
      return { ...base, line: `${name}: a rule we have added since you saved this.` };
    case "gone":
      return { ...base, line: `${name}: a rule we no longer check.` };
  }
}

function sourceLine(c: SourceChange, lookup: Lookup): SourceLine {
  const label = sourceLabel(c.title);
  const kind = lookup(c.id);
  const status = kind ? (kind.binding ? "binding text" : "guidance") : undefined;
  const parts: string[] = [];
  if (c.kinds.includes("gone")) parts.push("no longer in our legal content");
  if (c.kinds.includes("wording")) parts.push("our text of it changed");
  if (c.kinds.includes("binding")) parts.push("its status as binding text or guidance changed");
  if (c.kinds.includes("date")) {
    const a = when(c.fromDate);
    const b = when(c.toDate);
    parts.push(`applies from ${b ?? "no set date"}${a ? `, was ${a}` : ", had no set date"}`);
  }
  const ruleCount = c.ruleIds.filter((id) => id !== "2-scope").length;
  const reach =
    ruleCount > 0
      ? `${ruleCount} ${ruleCount === 1 ? "rule rests" : "rules rest"} on it.`
      : "It bears on whether the Act covers the tool at all.";
  return {
    id: c.id,
    label,
    ruleCount,
    line: `${label}${status ? ` (${status})` : ""}: ${parts.join("; ")}. ${reach}`,
  };
}

/** Who should look, from the same view the report uses (it keeps the saved flow's context). */
function reviewLine(input: string): { lawyerLine?: string } {
  const level = reviewLevelOf(input);
  if (level === undefined || level === "automatic") return {};
  const who = level === "lawyer" ? "a lawyer" : "a compliance expert";
  return { lawyerLine: `Our review rules suggest ${who} should look at this report.` };
}

/** Where a saved report stands against today's legal content. */
export function trackingOf(row: TrackedRow, lookup: Lookup = provision): Tracking {
  const snapshot = parseSnapshot(row.ruleSnapshot ?? "");
  if (!snapshot) return { status: "untracked", line: UNTRACKED };
  const answers = answersOf(row.input);
  // A finished check has every answer, so one step gives its result; a question means it cannot be read.
  const step = answers ? nextFullStep(answers) : undefined;
  if (!answers || step?.kind !== "result") return { status: "untracked", line: CANNOT_COMPARE };

  const found = changesSince(snapshot, answers, lookup);
  if (found.rules.length === 0 && found.sources.length === 0) {
    return {
      status: "same",
      line: `Checked against ${LEGAL_CONTENT_VERSION}: none of the rules, dates or articles it rests on has changed.`,
    };
  }
  const was = row.knowledgeVersion;
  return {
    status: "affected",
    headline:
      was === LEGAL_CONTENT_VERSION
        ? `Made with legal content ${was}; we have since corrected parts of it.`
        : `Made with legal content ${was}; today’s is ${LEGAL_CONTENT_VERSION}.`,
    // A rule that only rests on a changed article is counted under that article, not listed again.
    rules: found.rules.filter((c) => c.kind !== "source").map(ruleLine),
    sources: found.sources.map((s) => sourceLine(s, lookup)),
    ...reviewLine(row.input),
  };
}

/** One line for the top of the page: how many saved reports the changes touch. */
export function pageLine(all: readonly Tracking[]): string | undefined {
  const affected = all.filter((t) => t.status === "affected").length;
  const untracked = all.filter((t) => t.status === "untracked").length;
  if (affected === 0 && untracked === 0) return undefined;
  const parts: string[] = [];
  if (affected > 0)
    parts.push(
      all.length === 1
        ? "Your saved report is touched by changes"
        : `${affected} of your ${all.length} saved reports ${affected === 1 ? "is" : "are"} touched by changes`,
    );
  if (untracked > 0) parts.push(`${untracked} cannot be compared`);
  return `${parts.join("; ")}.`;
}
