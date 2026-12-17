"use server";

import { caseStore, testCaseStore } from "@aag/db";
import { InvalidAnswerError, InvalidTestCaseError } from "@aag/engine";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { restore, view } from "../../lib/flow";
import { currentExpert, database } from "../../server/expert";
import { describeCase } from "../../server/describe-case";
import { createLimiter } from "../../server/limit";
import { NOTE_LIMIT, polishText } from "../../server/polish-text";
import { configuredModel } from "../../server/model";
import { ANSWERED } from "./case-state";
import { REFERENCE_PARTS } from "./parts";
import { caseFromFields, type Fields } from "./test-case-form";

async function open(id: unknown) {
  const expert = await currentExpert();
  if (!expert) throw new Error("Not signed in");
  const store = caseStore(await database());
  const found = await store.get(String(id));
  if (!found) throw new Error("No such case");
  return { expert, store, found };
}

export async function saveAnswers(form: FormData) {
  const { expert, store, found } = await open(form.get("case"));
  for (const part of REFERENCE_PARTS) {
    const value = form.get(part);
    if (typeof value === "string") {
      await store.answer(found.id, part, value.trim().slice(0, 4_000), expert.email);
    }
  }
  revalidatePath("/expert", "layout");
}

export async function markAnswered(form: FormData) {
  const { expert, store, found } = await open(form.get("case"));
  const done = !!form.get("done");
  await store.answer(found.id, ANSWERED, done ? "yes" : "", expert.email);
  revalidatePath("/expert", "layout");
  // Finished with this one: back to the cases. Reopening a case keeps you on it.
  if (done) redirect("/expert");
}

const NOTHING = "The description could not be written. Try again.";

export async function writeDescription(
  _previous: { problem: string },
  form: FormData,
): Promise<{ problem: string }> {
  const { store, found } = await open(form.get("case"));
  if (found.description) return { problem: "" };
  const model = configuredModel("summary");
  if (!model) return { problem: "No AI model is set up." };
  const flow = restore(found.input);
  const current = view(flow);
  if (current.kind !== "result") return { problem: NOTHING };
  const quotes = flow.hints.map((h) => h.quote);
  const text = await describeCase(model, found.tool, current.result.memo, quotes).catch(
    () => undefined,
  );
  if (!text) return { problem: NOTHING };
  await store.describe(found.id, text);
  revalidatePath(`/expert/${found.id}`);
  return { problem: "" };
}

const allowPolish = createLimiter(30, 600_000);

/** An expert's note, tidied by the model. The expert reads it and decides; nothing is saved here. */
export async function polishNote(note: string): Promise<{ text?: string; problem?: string }> {
  const expert = await currentExpert();
  if (!expert) throw new Error("Not signed in");
  if (typeof note !== "string" || !note.trim()) return { problem: "Write something first." };
  if (note.length > NOTE_LIMIT) return { problem: "The note is too long to tidy." };
  const model = configuredModel("summary");
  if (!model) return { problem: "No AI model is set up." };
  if (!allowPolish(expert.email))
    return { problem: "Too many requests. Try again in a few minutes." };
  const text = await polishText(model, note).catch(() => undefined);
  return text ? { text } : { problem: "The AI gave nothing usable. Your text is unchanged." };
}

export interface TestCaseState {
  readonly problem: string;
  /** What was typed, so a refused form comes back filled in. */
  readonly fields: Fields;
  readonly attempt: number;
}

export async function saveTestCase(
  previous: TestCaseState,
  form: FormData,
): Promise<TestCaseState> {
  const expert = await currentExpert();
  if (!expert) throw new Error("Not signed in");
  const store = testCaseStore(await database());
  const given = String(form.get("case") ?? "");
  if (given && !(await store.get(given))) throw new Error("No such case");
  const id = given || `test-${randomUUID().slice(0, 12)}`;
  const fields = Object.fromEntries(
    [...form].flatMap(([name, value]) => (typeof value === "string" ? [[name, value]] : [])),
  );
  const refused = (problem: string) => ({ problem, fields, attempt: previous.attempt + 1 });
  let entry;
  try {
    entry = caseFromFields(fields, id);
  } catch (error) {
    if (error instanceof InvalidTestCaseError || error instanceof InvalidAnswerError) {
      return refused(error.message);
    }
    throw error;
  }
  if (!(await store.save(entry, expert.email))) return refused("The list of test cases is full.");
  revalidatePath("/expert", "layout");
  redirect(`/expert/test-cases/${id}?saved=1`);
}
