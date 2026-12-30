import { loadPage } from "../../server/site-content";
import { ReadingPage } from "../../site/ReadingPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Terms of use" };

export default async function TermsPage() {
  const doc = await loadPage("terms");
  const home = await loadPage("home");
  const { company } = await loadPage("privacy");
  return <ReadingPage doc={doc} company={company} frame={home} page="terms" />;
}
