"use server";

import { caseStore, testCaseStore } from "@aag/db";
import { InvalidAnswerError, InvalidTestCaseError } from "@aag/engine";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { restore, view } from "../../lib/flow";
import { currentExpert, database } from "../../server/expert";
import { describeCase } from "../../server/describe-case";
import { configuredModel } from "../../server/model";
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
  revalidatePath(`/expert/${found.id}`);
}

export async function writeDescription(form: FormData) {
  const { store, found } = await open(form.get("case"));
  const model = configuredModel("summary");
  const current = view(restore(found.input));
  if (found.description || !model || current.kind !== "result") return;
  const text = await describeCase(model, found.tool, current.result.memo).catch(() => undefined);
  if (text) await store.describe(found.id, text);
  revalidatePath(`/expert/${found.id}`);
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
  revalidatePath("/expert/test-cases");
  redirect(`/expert/test-cases/${id}?saved=1`);
}
