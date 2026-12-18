/**
 * "Article 50(1): AI systems that…" is cited as "Article 50(1)". The official heading of some
 * provisions is itself banned product wording, so a source is named by its number; the link still
 * opens the full text.
 */
export const sourceLabel = (title: string): string =>
  title.replace(/^((?:Article|Annex) [^:]+):.*$/, "$1");
