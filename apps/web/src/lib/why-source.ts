// "Why we ask": the knowledge-base provision a question's plain explanation points at. The
// explanations name their Article in words ("Article 26 asks…"); the provision itself, its
// binding-or-guidance label and its link come from the legal knowledge base, never from this file.
import { PROVISIONS_2026_11, type Fact, type Provision } from "@aag/engine";

export function whySource(fact: Pick<Fact, "why">): Provision | undefined {
  const article = /Article (\d+)/.exec(fact.why)?.[1];
  if (!article) return undefined;
  const whole = `AIA-Art${article}`;
  return (
    PROVISIONS_2026_11.find((p) => p.id === whole) ??
    PROVISIONS_2026_11.find((p) => p.id.startsWith(`${whole}-`))
  );
}

/** The chip on a source note: the word is always shown, never colour alone. */
export const sourceKind = (provision: Pick<Provision, "binding">) =>
  provision.binding ? "Binding" : "Guidance";
