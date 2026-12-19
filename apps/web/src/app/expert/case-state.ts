// What the queue keeps about a case besides the reference answer, in the same table of parts.
import type { caseStore } from "@aag/db";

/** The expert's own mark that a case is done, never the number of fields saved. */
export const ANSWERED = "answered";
/** The email a customer left when asking for an expert. */
export const CONTACT = "contact";
/** The questions answered differently since the case was first sent. */
export const CHANGED = "changed";

/** These are not parts of a reference answer: never counted, listed or exported as one. */
export const NOT_REFERENCE: ReadonlySet<string> = new Set([ANSWERED, CONTACT, CHANGED]);

export async function inState(store: ReturnType<typeof caseStore>) {
  const written = await store.recentAnswers(100_000);
  const extra = written.filter((a) => NOT_REFERENCE.has(a.part));
  return (await store.listWithState()).map((c) => {
    const mine = extra.filter((a) => a.caseId === c.id);
    const part = (name: string) => mine.find((a) => a.part === name)?.answer;
    return {
      ...c,
      done: part(ANSWERED) !== undefined,
      parts: c.answers - mine.length,
      changed: part(CHANGED),
      contact: part(CONTACT),
      /** The experts who wrote on this case, newest first; the customer's own entries are not people here. */
      authors: [
        ...new Set(
          written
            .filter((a) => a.caseId === c.id && !NOT_REFERENCE.has(a.part))
            .map((a) => a.author),
        ),
      ],
    };
  });
}
