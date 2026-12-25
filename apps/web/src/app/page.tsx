import { homeSamples } from "../server/home-samples";
import { Home } from "../site/Home";
import { jsonForScript, siteUrl, structuredData } from "../site/seo";
import { loadPage } from "../server/site-content";

// The admin can change this page at any time, so it is read for every visit.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { hero, brand } = await loadPage("home");
  const title = `${brand.name}: which EU AI Act rules apply to your AI tool`;
  return {
    title: { absolute: title },
    description: hero.text,
    alternates: { canonical: "/" },
    openGraph: { title, description: hero.text, type: "website", url: "/" },
    twitter: { card: "summary", title, description: hero.text },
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
      <Home doc={doc} samples={homeSamples()} />
    </>
  );
}
