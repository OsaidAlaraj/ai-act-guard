// Whether a case is done is the expert's own mark, never the number of fields saved.
import type { caseStore } from "@aag/db";

/** The part that holds the mark. It is not one of the parts of a reference answer. */
export const ANSWERED = "answered";

export async function inState(store: ReturnType<typeof caseStore>) {
  const marked = new Set(
    (await store.recentAnswers(100_000)).filter((a) => a.part === ANSWERED).map((a) => a.caseId),
  );
  return (await store.listWithState()).map((c) => {
    const done = marked.has(c.id);
    return { ...c, done, parts: c.answers - (done ? 1 : 0) };
  });
}
