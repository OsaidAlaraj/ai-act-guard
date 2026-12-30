import { PRODUCT_SLUG } from "./brand";
/** "brightline-order-helper-report.pdf": plain letters only, so no name can break a header or a path. */
export function exportName(tool: string, kind: string, extension: string): string {
  const slug = tool
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
  return `${PRODUCT_SLUG}-${slug || "ai-tool"}-${kind}.${extension}`;
}
