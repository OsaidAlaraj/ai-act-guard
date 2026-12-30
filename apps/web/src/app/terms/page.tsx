import { loadPage } from "../../server/site-content";
import { ReadingPage } from "../../site/ReadingPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Terms of use" };

export default async function TermsPage() {
  const [doc, home, privacy] = await Promise.all([
    loadPage("terms"),
    loadPage("home"),
    loadPage("privacy"),
  ]);
  return (
    <ReadingPage
      doc={doc}
      company={privacy.company}
      frame={home}
      other={{ href: "/privacy", label: "Read the privacy page" }}
    />
  );
}
