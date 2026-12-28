import Link from "next/link";
import { Shell } from "../site/Shell";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Shell
      name="Keel"
      cta={{ label: "Check your tool", href: "/check" }}
      line="Indicative assessment, not legal advice."
    >
      <main id="main" className="kh-doc kh-doc--lost">
        <h1>This page does not exist</h1>
        <p className="kh-muted">The address may be wrong, or the page has moved.</p>
        <p className="kh-actions">
          <Link href="/check" className="kh-btn kh-btn--ink">
            Check your tool
          </Link>
        </p>
      </main>
    </Shell>
  );
}
