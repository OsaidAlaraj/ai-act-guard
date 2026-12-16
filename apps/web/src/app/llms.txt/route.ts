import { loadPage } from "../../server/site-content";
import { llmsText, siteUrl } from "../../site/seo";

// The admin can change the front page at any time, so this is read for every request.
export const dynamic = "force-dynamic";

export async function GET() {
  const body = llmsText(await loadPage("home"), siteUrl());
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
