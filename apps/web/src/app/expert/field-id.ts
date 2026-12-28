/** "hero › rows[2] › why: is too long" is about the field the editor calls "f-hero-rows-1-why". */
export function fieldIdOf(problem: string): string | undefined {
  const at = problem.indexOf(": ");
  const path = at > 0 ? problem.slice(0, at) : "";
  if (!path || path === "page") return undefined;
  const parts = path
    .split(" › ")
    .flatMap((part) => part.split(/\[(\d+)\]/).filter(Boolean))
    .map((part) => (/^\d+$/.test(part) ? String(Number(part) - 1) : part));
  return `f-${parts.join("-")}`;
}
