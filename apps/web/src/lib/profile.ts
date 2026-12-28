// The profile card (D14): what we know about the company and the tool so far. Only what the legal
// test asks is shown; a suggestion from their text is marked unconfirmed until they answer.
import { nextFullStep } from "@aag/engine";
import { answerText } from "./copy";
import { factById, type Flow } from "./flow";
import { toTicks } from "./screening";

type Side = "company" | "tool";

export const PROFILE_ROWS: Readonly<Record<string, readonly [Side, string]>> = {
  role: ["company", "Role"],
  euLink: ["company", "EU link"],
  publicSector: ["company", "Public body"],
  usesAi: ["tool", "Uses AI"],
  scopeExclusion: ["tool", "Left out of the Act"],
  interaction: ["tool", "Who talks to it"],
  writesOwnText: ["tool", "Creates content"],
  deepfake: ["tool", "Realistic fakes"],
  emotionOrBiometric: ["tool", "Reads people"],
  hiringUse: ["tool", "Hiring and work"],
  otherAnnexIII: ["tool", "Sensitive area"],
  annexArea: ["tool", "Listed area"],
  productRoute: ["tool", "Regulated product"],
  productSection: ["tool", "Product law list"],
  thirdPartyParts: ["tool", "Parts from others"],
  companySize: ["company", "Company size"],
  providerBase: ["company", "Established in"],
  supplyRole: ["company", "Brings in or resells"],
  realWorldTest: ["tool", "Real-world tests"],
  gpaiModel: ["company", "Offers an AI model"],
  systemicRisk: ["company", "Very large model"],
  profiling: ["tool", "Judges people"],
  taskType: ["tool", "Influence"],
  onMarketBeforeAug2026: ["tool", "Before Aug 2026"],
  onMarketHighRisk: ["tool", "Before Dec 2027"],
  publicCustomers: ["tool", "For public bodies"],
  trainsModels: ["tool", "Trained on data"],
  sectorOrCountries: ["tool", "Wider rules"],
};

/** Questions about one rule's detail, not about who they are or what the tool is. */
export const NOT_ON_PROFILE: Readonly<Record<string, string>> = {
  aiObvious: "a detail of one transparency rule",
  publicInterestText: "a detail of one transparency rule",
  humanEditorialControl: "a detail of one transparency rule",
  changedTool: "shows up as the role it leads to",
};

export interface ProfileRow {
  /** The fact it came from, which is what Edit opens. */
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly state: "answered" | "suggested" | "unsure";
}

export type Profile = Readonly<Record<Side, readonly ProfileRow[]>>;

/** The banned-use screen in one line. */
function banned(flow: Flow): ProfileRow | undefined {
  const id = flow.order.find((f) => factById(f)?.step === "prohibited");
  if (!id) return undefined;
  const { rows, unsure } = toTicks(flow.answers, flow.ticked);
  const value = rows.length
    ? `${rows.length} to check`
    : unsure.length
      ? "I don’t know"
      : "None ticked";
  const state = unsure.length && !rows.length ? "unsure" : "answered";
  return { id, label: "Banned uses", value, state };
}

export function profile(flow: Flow): Profile {
  const sides: Record<Side, ProfileRow[]> = { company: [], tool: [] };
  // Once every question is asked, a suggestion for one that was not can never be confirmed.
  const finished = nextFullStep(flow.answers).kind === "result";
  for (const [id, [side, label]] of Object.entries(PROFILE_ROWS)) {
    const given = flow.answers[id];
    const value = given ?? (finished ? undefined : flow.hints.find((h) => h.factId === id)?.value);
    const option = factById(id)?.options.find((o) => o.value === value);
    if (!option) continue;
    sides[side].push({
      id,
      label,
      value: value === "unknown" ? "Not known yet" : answerText(id, option).title,
      state: given === undefined ? "suggested" : value === "unknown" ? "unsure" : "answered",
    });
  }
  const summed = banned(flow);
  if (summed) sides.tool.push(summed);
  return sides;
}
