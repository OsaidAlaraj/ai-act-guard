import type { MetadataRoute } from "next";
import { siteUrl } from "../site/seo";

// Public pages only. A sitemap needs absolute addresses, so without a known site address it is empty.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  if (!base) return [];
  return ["/", "/check", "/privacy", "/terms", "/changelog"].map((path) => ({
    url: `${base}${path}`,
  }));
}
