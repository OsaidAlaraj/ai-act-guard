// The expert's test case form, and the export the test runner reads (D9, D15). Pure: no session,
// no database.
import { NOT_REFERENCE } from "./case-state";
import {
  FULL_FACTS,
  FULL_RULES,
  InvalidTestCaseError,
  PROVISIONS_2026_11,
  parseTestCase,
  type TestCase,
} from "@aag/engine";
import { REVIEW_LABELS, ROLE_LABELS } from "./labels";

/** What the form holds, by field name. */
export type Fields = Readonly<Record<string, string>>;

const KNOWN = new Map(PROVISIONS_2026_11.map((p) => [p.id.toLowerCase(), p.id]));

/** A knowledge-base id, typed as such or as "Article 6(2)". Nothing when it is neither. */
function provisionId(written: string): string | undefined {
  const exact = KNOWN.get(written.toLowerCase());
  if (exact) return exact;
  const article = /^art(?:icle|\.)?\s*(\d+)(?:\((\d+)\))?(?:\(\w+\))?$/i.exec(written);
  if (!article) return undefined;
  const [, number, paragraph] = article;
  return KNOWN.get(`aia-art${number}-${paragraph}`) ?? KNOWN.get(`aia-art${number}`.toLowerCase());
}

export function articles(written: string): { ids: string[]; unknown: string[] } {
  const ids = new Set<string>();
  const unknown: string[] = [];
  for (const part of written
    .split(/[,;\n]+|\band\b/i)
    .map((p) => p.trim())
    .filter(Boolean)) {
    const id = provisionId(part);
    if (id) ids.add(id);
    else unknown.push(part);
  }
  return { ids: [...ids], unknown };
}

const picked = (fields: Fields, prefix: string, ids: readonly string[]) =>
  Object.fromEntries(
    ids.flatMap((id) => (fields[`${prefix}${id}`] ? [[id, fields[`${prefix}${id}`]!]] : [])),
  );

/** Throws InvalidTestCaseError with a message the expert can act on. */
export function caseFromFields(fields: Fields, id: string): TestCase {
  // The form's own limit, for a request that did not come through it.
  if ((fields.articles?.length ?? 0) > 2_000) {
    throw new InvalidTestCaseError("Keep the list of articles under 2000 characters.");
  }
  const cited = articles(fields.articles ?? "");
  if (cited.unknown.length) {
    throw new InvalidTestCaseError(
      `Not in the legal knowledge base: ${cited.unknown.join(", ")}. Write it like AIA-Art26.`,
    );
  }
  const findings = picked(
    fields,
    "finding.",
    FULL_RULES.map((r) => r.id),
  );
  const reference = {
    ...(fields.role ? { role: fields.role } : {}),
    ...(fields.review ? { review: fields.review } : {}),
    ...(cited.ids.length ? { citations: cited.ids } : {}),
    ...(Object.keys(findings).length ? { findings } : {}),
    ...(fields.notes?.trim() ? { notes: fields.notes.trim() } : {}),
  };
  return parseTestCase({
    id,
    title: fields.title?.trim(),
    link: fields.link?.trim(),
    description: fields.description?.trim(),
    documents: fields.document?.trim() ? [fields.document.trim()] : [],
    facts: picked(
      fields,
      "fact.",
      FULL_FACTS.map((f) => f.id),
    ),
    // The export names no person: who wrote it is kept in the database only.
    ...(Object.keys(reference).length
      ? { reference: { author: "Expert (dashboard)", ...reference } }
      : {}),
  });
}

export function fieldsFromCase(entry: TestCase): Fields {
  const { reference } = entry;
  const prefixed = (prefix: string, values: object = {}) =>
    Object.entries(values).map(([id, value]) => [`${prefix}${id}`, String(value)]);
  return Object.fromEntries([
    ["title", entry.title],
    ["link", entry.link ?? ""],
    ["description", entry.description ?? ""],
    ["document", (entry.documents ?? []).join("\n\n")],
    ...prefixed("fact.", entry.facts),
    ["role", reference?.role ?? ""],
    ["review", reference?.review ?? ""],
    ...prefixed("finding.", reference?.findings),
    ["articles", (reference?.citations ?? []).join(", ")],
    ["notes", reference?.notes ?? ""],
  ]);
}

export interface Correction {
  readonly id: string;
  /** The assessment's saved flow. */
  readonly input: string;
  readonly answers: readonly { readonly part: string; readonly answer: string }[];
}

/**
 * An expert's correction as a test case. The company and tool name fields are left out, though the
 * description or link may still name them. Nothing when there is no correction, or no text a model
 * could read (an uploaded document is not kept).
 */
export function caseFromCorrection({ id, input, answers: all }: Correction): TestCase | undefined {
  // The queue's own notes, and the customer's email, are not part of the reference answer.
  const answers = all.filter((a) => !NOT_REFERENCE.has(a.part));
  if (!answers.length) return undefined;
  const part = new Map(answers.map((a) => [a.part, a.answer]));
  // The key, or the words shown for it, as older answers were typed.
  const word = <T extends string>(name: string, labels: Readonly<Record<T, string>>) => {
    const written = part.get(name)?.trim().toLowerCase();
    return (Object.keys(labels) as T[]).find(
      (key) => key === written || labels[key].toLowerCase() === written,
    );
  };
  const role = word("expected-role", ROLE_LABELS);
  const review = word("escalation", REVIEW_LABELS);
  const cited = articles(part.get("articles") ?? "").ids;
  try {
    const flow = JSON.parse(input) as Record<string, unknown>;
    return parseTestCase({
      id: `correction-${id}`,
      title: `Corrected assessment ${id.slice(0, 8)}`,
      link: flow.link,
      description: flow.description,
      facts: flow.answers,
      reference: {
        author: "Expert correction (dashboard)",
        ...(role ? { role } : {}),
        ...(review ? { review } : {}),
        ...(cited.length ? { citations: cited } : {}),
        notes: answers
          .map((a) => `${a.part}: ${a.answer}`)
          .join("\n")
          .slice(0, 8_000),
      },
    });
  } catch {
    return undefined;
  }
}
