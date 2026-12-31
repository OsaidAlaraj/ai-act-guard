import { homeSite } from "../server/home-site";
import { Home } from "../site/Home";
import { jsonForScript, siteUrl, structuredData } from "../site/seo";
import { loadPage } from "../server/site-content";

// The admin can change this page at any time, so it is read for every visit.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { brand } = await loadPage("home");
  const title = `${brand.name}: ${brand.tagline}`;
  return {
    title: { absolute: title },
    description: brand.description,
    alternates: { canonical: "/" },
    openGraph: { title, description: brand.description, type: "website", url: "/" },
    twitter: { card: "summary", title, description: brand.description },
  };
}

export default async function HomePage() {
  const doc = await loadPage("home");
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonForScript(structuredData(doc, siteUrl())) }}
      />
      <Home doc={doc} site={homeSite()} />
    </>
  );
}
