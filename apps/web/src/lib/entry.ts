export type EntryField = "link" | "tool" | "company";

/** A page address as people paste it: the scheme may be left off, the dot in the name may not. */
function looksLikeAddress(link: string): boolean {
  const full = /^[a-z][a-z0-9+.-]*:\/\//i.test(link) ? link : `https://${link}`;
  if (/\s/.test(link) || !URL.canParse(full)) return false;
  const url = new URL(full);
  return /^https?:$/.test(url.protocol) && url.hostname.includes(".");
}

/** Every field of the start form that is wrong, in the order they stand on screen. */
export function entryProblems(values: Record<EntryField, string>) {
  const problems: Partial<Record<EntryField, string>> = {};
  const link = values.link.trim();
  if (link && !looksLikeAddress(link)) {
    problems.link = "Enter a full page address, such as https://example.com/tool.";
  }
  if (!values.tool.trim()) problems.tool = "Enter a tool name.";
  if (!values.company.trim()) problems.company = "Enter a company name.";
  return problems;
}
