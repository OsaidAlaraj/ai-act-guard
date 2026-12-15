"use server";

import { caseStore } from "@aag/db";
import { revalidatePath } from "next/cache";
import { restore, view } from "../../lib/flow";
import { currentExpert, database } from "../../server/expert";
import { describeCase } from "../../server/describe-case";
import { configuredModel } from "../../server/model";
import { REFERENCE_PARTS } from "./parts";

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
