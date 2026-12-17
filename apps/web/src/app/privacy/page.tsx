import Link from "next/link";
import { Logo } from "../../components/Logo";
import { loadPage } from "../../server/site-content";
import { Prose } from "../../site/Prose";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacy and policy" };

export default async function PrivacyPage() {
  const doc = await loadPage("privacy");
  const home = await loadPage("home");
  return (
    <div className="site">
      <header className="site-nav">
        <div className="site-in">
          <p className="brand">
            <Link href="/" className="brand-home" aria-label={`${home.brand.name}, front page`}>
              <Logo />
              {home.brand.name}
            </Link>
          </p>
          <Link href="/" className="site-ghost">
            Back to the front page
          </Link>
          <Link href="/check" className="primary site-btn">
            {home.nav.cta.label}
          </Link>
        </div>
      </header>
      <main className="site-in site-doc">
        <h1>{doc.title}</h1>
        <p className="muted">{doc.updated}</p>
        {doc.status && <p className="site-draft">{doc.status}</p>}
        <p className="site-sub">{doc.intro}</p>
        {doc.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            <Prose text={s.text} />
          </section>
        ))}
      </main>
    </div>
  );
}
