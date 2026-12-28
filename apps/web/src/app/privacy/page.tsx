import { loadPage } from "../../server/site-content";
import { ReadingPage } from "../../site/ReadingPage";
import { Shell } from "../../site/Shell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacy and policy" };

export default async function PrivacyPage() {
  const doc = await loadPage("privacy");
  const home = await loadPage("home");
  return (
    <Shell name={home.brand.name} cta={home.nav.cta} line={home.footer.line}>
      <ReadingPage doc={doc} company={doc.company} />
    </Shell>
  );
}
