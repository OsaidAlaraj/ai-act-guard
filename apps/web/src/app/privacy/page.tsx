import { loadPage } from "../../server/site-content";
import { ReadingPage } from "../../site/ReadingPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacy and policy" };

export default async function PrivacyPage() {
  const [doc, home] = await Promise.all([loadPage("privacy"), loadPage("home")]);
  return (
    <ReadingPage
      doc={doc}
      company={doc.company}
      frame={home}
      other={{ href: "/terms", label: "Read the terms of use" }}
    />
  );
}
