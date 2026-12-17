import type { MetadataRoute } from "next";
import { siteUrl } from "../site/seo";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [{ userAgent: "*", allow: ["/", "/llms.txt"], disallow: ["/expert", "/api"] }],
    ...(base ? { sitemap: `${base}/sitemap.xml` } : {}),
  };
}
