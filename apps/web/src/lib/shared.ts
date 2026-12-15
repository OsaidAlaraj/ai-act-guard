// Rules that are open for the same reason say the same thing. It is said once, above them.
import type { FullObligation } from "@aag/engine";

export const sentences = (text: string) => text.split(/(?<=\.)\s+(?=[A-Z])/);

/** The closing sentences and missing facts every rule in the group shares. */
export function shared(group: readonly FullObligation[]) {
  if (group.length < 2) return { tail: [] as string[], missing: [] as string[] };
  const [first, ...rest] = group.map((o) => sentences(o.reason).reverse());
  let n = 0;
  // Each rule keeps at least its first sentence.
  while (n < first!.length - 1 && rest.every((s) => n < s.length - 1 && s[n] === first![n])) n += 1;
  const missing = group[0]!.missingFacts.filter((id) =>
    group.every((o) => o.missingFacts.includes(id)),
  );
  return { tail: first!.slice(0, n).reverse(), missing };
}

/** A rule's reason without the part that was said above its group. */
export const own = (reason: string, tail: readonly string[]) => {
  const all = sentences(reason);
  return all.slice(0, all.length - tail.length).join(" ");
};
