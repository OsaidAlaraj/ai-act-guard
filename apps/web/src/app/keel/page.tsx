import { Page } from "../../brightline/frames";
import { homeSite } from "../../server/home-site";
import { loadPage } from "../../server/site-content";
import { Specimen } from "./Specimen";

export const dynamic = "force-dynamic";
// F-27: the design system page is not for search engines.
export const metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

/** Every shared part of the look, with rings worked out by the rules engine. Not linked, not in the sitemap. */
export default async function KeelPartsPage() {
  const home = await loadPage("home");
  return (
    <Page frame={home}>
      <Specimen site={homeSite()} />
    </Page>
  );
}
