// What the shared parts say about a verdict. Plain values, so a page on the server can use them too.
export type Verdict = "applies" | "cannot-tell" | "does-not-apply";
export const WORD: Record<Verdict, string> = {
  applies: "Applies",
  "cannot-tell": "Can’t tell yet",
  "does-not-apply": "Doesn’t apply",
};
export const tally = (r: { applies: number; cannotTell: number; doesNotApply: number }) =>
  `${r.applies} ${r.applies === 1 ? "applies" : "apply"}, ${r.cannotTell} can’t tell yet, ${r.doesNotApply} ${r.doesNotApply === 1 ? "doesn’t" : "don’t"} apply`;
export const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
/** What a request to the server answers: the value, or one plain sentence about what went wrong. */
export type Reply<T> = { ok: true; value: T } | { ok: false; problem: string };
const MARK: Record<Verdict, string> = { applies: "a", "cannot-tell": "u", "does-not-apply": "d" };
/** One letter per rule: a applies, u can't tell yet, d doesn't apply. The ring draws them. */
export const marksOf = (rules: readonly { verdict: Verdict }[]) =>
  rules.map((o) => MARK[o.verdict]).join("");
