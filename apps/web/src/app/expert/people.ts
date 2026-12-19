// How a person looks wherever they appear on the expert screens: one fill and one pair of
// initials per email, the same on the desk, in a case and in the team list.

/** Flat fills; white initials reach 4.5:1 on each (checked in `people.test.ts`). */
export const AVATAR_FILLS = ["#5b6b8c", "#0b7a6e", "#b5523a"] as const;

/** A stable pick: the same address always gets the same fill. */
export function personFill(email: string): (typeof AVATAR_FILLS)[number] {
  let hash = 2166136261;
  for (const char of email.trim().toLowerCase()) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  }
  return AVATAR_FILLS[hash % AVATAR_FILLS.length]!;
}

/** "lena.k@x.test" → "LK"; a single-part name gives its first two letters. */
export function initials(email: string): string {
  const name = email.split("@")[0] ?? "";
  const parts = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const letters =
    parts.length > 1 ? `${parts[0]![0]}${parts[1]![0]}` : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}
