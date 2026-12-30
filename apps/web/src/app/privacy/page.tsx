import { loadPage } from "../../server/site-content";
import { ReadingPage } from "../../site/ReadingPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacy and policy" };

export default async function PrivacyPage() {
  const doc = await loadPage("privacy");
  const home = await loadPage("home");
  return <ReadingPage doc={doc} company={doc.company} frame={home} page="privacy" />;
}
