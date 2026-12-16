import { Home } from "../site/Home";
import { loadPage } from "../server/site-content";

// The admin can change this page at any time, so it is read for every visit.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { hero, brand } = await loadPage("home");
  const title = `${brand.name}: which EU AI Act rules apply to your AI tool`;
  return {
    title: { absolute: title },
    description: hero.text,
    openGraph: { title, description: hero.text, type: "website" },
  };
}

export default async function HomePage() {
  return <Home doc={await loadPage("home")} />;
}
