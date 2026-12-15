import { Home } from "../site/Home";
import { loadPage } from "../server/site-content";

// The admin can change this page at any time, so it is read for every visit.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { hero } = await loadPage("home");
  return { title: "AI Act Guard", description: hero.text };
}

export default async function HomePage() {
  return <Home doc={await loadPage("home")} />;
}
