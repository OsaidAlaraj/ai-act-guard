// The company tools list: which saved checks belong to which tool, and the overview of them all.
// Pure. Verdict names come from the engine's own list, never a typed one (coverage rule).
import type { StepVerdict } from "@aag/engine";
import { VERDICT_ORDER, VERDICT_WORD, type VerdictCounts } from "../components/keel/verdict";

export const MAX_NAME = 80;
export const MAX_SOURCE = 500;

/** The verdicts a check can give, or no check yet. */
export type ToolState = StepVerdict | "not-checked";

export interface ToolRow {
  readonly id: string;
  readonly name: string;
  readonly source: string;
}

export interface ReportRow {
  readonly id: string;
  readonly toolId: string | null;
  readonly tool: string;
  readonly company: string;
  readonly createdAt: Date;
  readonly applies: number;
  readonly cannotTell: number;
  readonly doesNotApply: number;
}

export interface ToolEntry<R extends ReportRow = ReportRow> {
  readonly tool: ToolRow;
  /** Every saved check of this tool, newest first. */
  readonly history: readonly R[];
  readonly latest: R | undefined;
  readonly counts: VerdictCounts | undefined;
  readonly state: ToolState;
  /** At least one rule applies in the latest check. */
  readonly needsAction: boolean;
}

/** A saved report's three numbers under the engine's verdict names (a new verdict fails here). */
export const countsOf = (r: ReportRow): VerdictCounts => ({
  applies: r.applies,
  "cannot-tell": r.cannotTell,
  "does-not-apply": r.doesNotApply,
});

/** What needs acting on first wins: applies, then can't tell yet, then doesn't apply. */
export const stateOf = (counts: VerdictCounts | undefined): ToolState =>
  (counts && VERDICT_ORDER.find((v) => counts[v] > 0)) || "not-checked";

export const stateWord = (state: ToolState): string =>
  state === "not-checked" ? "Not checked yet" : VERDICT_WORD[state];

export const STATES: readonly ToolState[] = [...VERDICT_ORDER, "not-checked"];
const rank = (state: ToolState) => STATES.indexOf(state);

const newestFirst = (a: ReportRow, b: ReportRow) =>
  b.createdAt.getTime() - a.createdAt.getTime() || a.id.localeCompare(b.id);

/**
 * The tools with their checks grouped, what needs action first. Reports with no tool, or one the
 * account does not hold, are returned apart as `loose`.
 */
export function groupTools<R extends ReportRow>(tools: readonly ToolRow[], reports: readonly R[]) {
  const known = new Set(tools.map((t) => t.id));
  const loose = reports.filter((r) => !r.toolId || !known.has(r.toolId)).sort(newestFirst);
  const entries: ToolEntry<R>[] = tools.map((tool) => {
    const history = reports.filter((r) => r.toolId === tool.id).sort(newestFirst);
    const latest = history[0];
    const counts = latest && countsOf(latest);
    const state = stateOf(counts);
    return { tool, history, latest, counts, state, needsAction: (counts?.applies ?? 0) > 0 };
  });
  entries.sort(
    (a, b) =>
      rank(a.state) - rank(b.state) ||
      a.tool.name.localeCompare(b.tool.name) ||
      a.tool.id.localeCompare(b.tool.id),
  );
  return { entries, loose };
}

/** How many tools are in each state, and how many need action. Never a score. */
export function summarise(entries: readonly ToolEntry<ReportRow>[]) {
  const byState = Object.fromEntries(
    STATES.map((s) => [s, entries.filter((e) => e.state === s).length]),
  ) as Record<ToolState, number>;
  return {
    tools: entries.length,
    byState,
    needAction: entries.filter((e) => e.needsAction).length,
  };
}

export type ToolInput = {
  readonly name: string;
  /** A link, a few words about the tool, or nothing. */
  readonly source: string;
  readonly kind: "link" | "description" | "none";
};
export type ToolInputResult =
  | { readonly ok: true; readonly value: ToolInput }
  | { readonly ok: false; readonly problem: "name" | "source" | "bad" };

// NUL and the other control characters (a new line and a tab are allowed in a description).
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const NEW_LINE = /[\r\n]/;
/** Starts like an address ("scheme:" then no space); "Note: it ranks CVs" is a sentence. */
const LOOKS_LIKE_LINK = /^[a-z][a-z0-9+.-]*:\S/i;
const WEB_LINK = /^https?:\/\/\S+$/i;

function isWebLink(text: string): boolean {
  if (!WEB_LINK.test(text)) return false;
  try {
    const url = new URL(text);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/** The checked form of a name and link or description typed by a customer: untrusted text. */
export function toolInputFrom(value: unknown): ToolInputResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, problem: "bad" };
  }
  const { name: rawName, source: rawSource = "" } = value as Record<string, unknown>;
  if (typeof rawName !== "string") return { ok: false, problem: "name" };
  const name = rawName.trim();
  if (!name || name.length > MAX_NAME || CONTROL.test(name) || NEW_LINE.test(name)) {
    return { ok: false, problem: "name" };
  }
  if (typeof rawSource !== "string") return { ok: false, problem: "source" };
  const source = rawSource.trim();
  if (source.length > MAX_SOURCE || CONTROL.test(source)) return { ok: false, problem: "source" };
  if (!source) return { ok: true, value: { name, source, kind: "none" } };
  // Something that starts like an address must be a real http or https one: no script, data or
  // file address is kept, even by accident.
  if (LOOKS_LIKE_LINK.test(source)) {
    return isWebLink(source)
      ? { ok: true, value: { name, source, kind: "link" } }
      : { ok: false, problem: "source" };
  }
  return { ok: true, value: { name, source, kind: "description" } };
}

/** What the check's first screen starts with for a tool of the list: its name, company and link. */
export function prefillOf(tool: ToolRow, company = "") {
  const checked = toolInputFrom({ name: tool.name, source: tool.source });
  const kind = checked.ok ? checked.value.kind : "none";
  return {
    tool: tool.name,
    company,
    link: kind === "link" ? tool.source : "",
    description: kind === "description" ? tool.source : "",
  };
}

/** The sentence for a refusal, said in plain words next to the field. */
export function problemText(problem: string | undefined): string {
  if (problem === "name") {
    return `Give the tool a name of up to ${MAX_NAME} characters, on one line.`;
  }
  if (problem === "source") {
    return `Use a web address that starts with http:// or https://, or a short description of up to ${MAX_SOURCE} characters.`;
  }
  if (problem === "full") return "Your list is full. Remove a tool before adding another.";
  return "We could not do that. Try again in a moment.";
}

/** The shape of an id this site makes (a UUID); anything else is no tool, without asking the database. */
export const isToolId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
