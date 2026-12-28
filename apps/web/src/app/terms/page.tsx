import { loadPage } from "../../server/site-content";
import { ReadingPage } from "../../site/ReadingPage";
import { Shell } from "../../site/Shell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Terms of use" };

export default async function TermsPage() {
  const doc = await loadPage("terms");
  const home = await loadPage("home");
  const { company } = await loadPage("privacy");
  return (
    <Shell name={home.brand.name} cta={home.nav.cta} line={home.footer.line}>
      <ReadingPage doc={doc} company={company} />
    </Shell>
  );
}
